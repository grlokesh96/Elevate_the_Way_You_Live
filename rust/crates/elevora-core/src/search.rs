//! Property search, catalogue filters, sorting and pagination.
//!
//! Port of `src/lib/property-search.ts` and `src/lib/property-catalogue.ts`.
//! Filter semantics, default values and the serialised URL shape are preserved
//! so shared links behave identically.

use crate::catalog::{Listing, catalog};
use crate::query::Query;

pub const CATALOGUE_PAGE_SIZE: usize = 6;

pub const SORTS: [(&str, &str); 6] = [
    ("featured", "Featured"),
    ("newest", "Newest"),
    ("price-asc", "Price: low to high"),
    ("price-desc", "Price: high to low"),
    ("area-asc", "Area: small to large"),
    ("area-desc", "Area: large to small"),
];

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Filters {
    pub query: String,
    pub location: String,
    pub category: String,
    pub min_price: String,
    pub max_price: String,
    pub bedrooms: String,
    pub min_area: String,
    pub status: String,
    pub possession: String,
    pub amenities: Vec<String>,
    pub sort: String,
    pub page: usize,
    pub view: String,
}

impl Default for Filters {
    fn default() -> Self {
        Self {
            query: String::new(),
            location: "all".to_string(),
            category: "all".to_string(),
            min_price: String::new(),
            max_price: String::new(),
            bedrooms: "any".to_string(),
            min_area: String::new(),
            status: "all".to_string(),
            possession: "any".to_string(),
            amenities: Vec::new(),
            sort: "featured".to_string(),
            page: 1,
            view: "grid".to_string(),
        }
    }
}

fn is_amenity(value: &str) -> bool {
    catalog()
        .labels()
        .get("amenities")
        .is_some_and(|labels| labels.get(value).is_some())
}

fn is_sort(value: &str) -> bool {
    SORTS.iter().any(|(id, _)| *id == value)
}

fn is_view(value: &str) -> bool {
    matches!(value, "grid" | "list" | "map")
}

fn parse_positive(raw: Option<&str>) -> String {
    let Some(raw) = raw else {
        return String::new();
    };
    if let Ok(number) = raw.parse::<f64>() {
        if number.is_finite() && number > 0.0 {
            return crate::json::format_number(number);
        }
    }
    String::new()
}

/// Parses catalogue filters from a query string.
#[must_use]
pub fn parse_filters(raw_query: &str) -> Filters {
    let query = Query::parse(raw_query);
    let amenities = query
        .get("amenities")
        .unwrap_or("")
        .split(',')
        .filter(|value| !value.is_empty() && is_amenity(value))
        .map(ToString::to_string)
        .collect();
    let page = query
        .get("page")
        .and_then(|value| value.parse::<f64>().ok())
        .filter(|value| value.is_finite() && value.fract() == 0.0 && *value > 0.0)
        .map_or(1, |value| value as usize);
    let sort = query.value("sort", "featured");
    let view = query.value("view", "grid");

    Filters {
        query: query.value("q", ""),
        location: query.value("location", "all"),
        category: query.value("type", "all"),
        min_price: parse_positive(query.get("min")),
        max_price: parse_positive(query.get("max")),
        bedrooms: query.value("beds", "any"),
        min_area: parse_positive(query.get("area")),
        status: query.value("status", "all"),
        possession: query.value("possession", "any"),
        amenities,
        sort: if is_sort(&sort) {
            sort
        } else {
            "featured".to_string()
        },
        page,
        view: if is_view(&view) {
            view
        } else {
            "grid".to_string()
        },
    }
}

/// Serialises filters the way `serializeCatalogueFilters` does.
#[must_use]
pub fn serialize_filters(filters: &Filters) -> String {
    let mut pairs: Vec<(&str, String)> = Vec::new();
    if !filters.query.trim().is_empty() {
        pairs.push(("q", filters.query.trim().to_string()));
    }
    if filters.location != "all" {
        pairs.push(("location", filters.location.clone()));
    }
    if filters.category != "all" {
        pairs.push(("type", filters.category.clone()));
    }
    if !filters.min_price.is_empty() {
        pairs.push(("min", filters.min_price.clone()));
    }
    if !filters.max_price.is_empty() {
        pairs.push(("max", filters.max_price.clone()));
    }
    if filters.bedrooms != "any" {
        pairs.push(("beds", filters.bedrooms.clone()));
    }
    if !filters.min_area.is_empty() {
        pairs.push(("area", filters.min_area.clone()));
    }
    if filters.status != "all" {
        pairs.push(("status", filters.status.clone()));
    }
    if filters.possession != "any" {
        pairs.push(("possession", filters.possession.clone()));
    }
    if !filters.amenities.is_empty() {
        pairs.push(("amenities", filters.amenities.join(",")));
    }
    if filters.sort != "featured" {
        pairs.push(("sort", filters.sort.clone()));
    }
    if filters.page > 1 {
        pairs.push(("page", filters.page.to_string()));
    }
    if filters.view != "grid" {
        pairs.push(("view", filters.view.clone()));
    }
    crate::query::serialize(&pairs)
}

#[must_use]
pub fn catalogue_url(pathname: &str, filters: &Filters) -> String {
    let query = serialize_filters(filters);
    if query.is_empty() {
        pathname.to_string()
    } else {
        format!("{pathname}?{query}")
    }
}

fn matches_possession(listing: Listing<'_>, possession: &str) -> bool {
    if possession == "any" {
        return true;
    }
    if possession == "ready" {
        return listing.construction_status() == "ready-to-move";
    }
    let Some(date) = listing.possession_date() else {
        return false;
    };
    let year: i64 = date
        .get(0..4)
        .and_then(|value| value.parse().ok())
        .unwrap_or(0);
    possession.parse::<i64>().is_ok_and(|limit| year <= limit)
}

/// True when the listing matches every active filter.
#[must_use]
pub fn matches(listing: Listing<'_>, filters: &Filters) -> bool {
    let query = filters.query.trim().to_lowercase();
    let min_price = filters.min_price.parse::<f64>().unwrap_or(0.0);
    let max_price = filters
        .max_price
        .parse::<f64>()
        .ok()
        .filter(|value| *value > 0.0)
        .unwrap_or(f64::INFINITY);
    let min_bedrooms = if filters.bedrooms == "any" {
        0
    } else {
        filters.bedrooms.parse::<i64>().unwrap_or(0)
    };
    let min_area = filters.min_area.parse::<f64>().unwrap_or(0.0);

    if !query.is_empty() {
        let haystack = format!(
            "{} {} {} {}",
            listing.title(),
            listing.location().locality(),
            listing.summary(),
            listing.category()
        )
        .to_lowercase();
        if !haystack.contains(&query) {
            return false;
        }
    }
    if filters.location != "all" && listing.location().locality() != filters.location {
        return false;
    }
    if filters.category != "all" && listing.category() != filters.category {
        return false;
    }
    if listing.price() < min_price || listing.price() > max_price {
        return false;
    }
    if min_bedrooms > 0 {
        match listing.bedrooms() {
            Some(bedrooms) if bedrooms >= min_bedrooms => {}
            _ => return false,
        }
    }
    if listing.area() < min_area {
        return false;
    }
    if filters.status != "all" && listing.construction_status() != filters.status {
        return false;
    }
    if !matches_possession(listing, &filters.possession) {
        return false;
    }
    if !filters.amenities.is_empty() {
        let amenities = listing.amenity_ids();
        if !filters
            .amenities
            .iter()
            .all(|wanted| amenities.iter().any(|actual| actual == wanted))
        {
            return false;
        }
    }
    true
}

/// Filters and sorts the catalogue. Ties keep the reference (source) order,
/// which matches JavaScript's stable `Array#sort`.
#[must_use]
pub fn results(filters: &Filters) -> Vec<Listing<'static>> {
    let mut listings: Vec<Listing<'static>> = catalog()
        .listings()
        .iter()
        .map(Listing::new)
        .filter(|listing| matches(*listing, filters))
        .collect();

    match filters.sort.as_str() {
        "newest" => listings.sort_by_key(|listing| {
            std::cmp::Reverse(
                catalog()
                    .detail_for(listing.id())
                    .map_or(String::new(), |detail| detail.published_at().to_string()),
            )
        }),
        "price-asc" => listings.sort_by(|a, b| a.price().total_cmp(&b.price())),
        "price-desc" => listings.sort_by(|a, b| b.price().total_cmp(&a.price())),
        "area-asc" => listings.sort_by(|a, b| a.area().total_cmp(&b.area())),
        "area-desc" => listings.sort_by(|a, b| b.area().total_cmp(&a.area())),
        _ => listings.sort_by_key(|listing| std::cmp::Reverse(listing.featured())),
    }
    listings
}

pub struct Pagination<'a> {
    pub items: Vec<Listing<'a>>,
    pub total_pages: usize,
    pub current_page: usize,
}

#[must_use]
pub fn paginate<'a>(listings: &[Listing<'a>], page: usize) -> Pagination<'a> {
    let total_pages = listings.len().div_ceil(CATALOGUE_PAGE_SIZE).max(1);
    let current_page = page.clamp(1, total_pages);
    let start = (current_page - 1) * CATALOGUE_PAGE_SIZE;
    let items: Vec<Listing<'a>> = listings
        .iter()
        .skip(start)
        .take(CATALOGUE_PAGE_SIZE)
        .copied()
        .collect();
    Pagination {
        items,
        total_pages,
        current_page,
    }
}

/// Number of active filters, shown on the "clear filters" control.
#[must_use]
pub fn active_filter_count(filters: &Filters) -> usize {
    let mut count = 0;
    if !filters.query.trim().is_empty() {
        count += 1;
    }
    if filters.location != "all" {
        count += 1;
    }
    if filters.category != "all" {
        count += 1;
    }
    if !filters.min_price.is_empty() {
        count += 1;
    }
    if !filters.max_price.is_empty() {
        count += 1;
    }
    if filters.bedrooms != "any" {
        count += 1;
    }
    if !filters.min_area.is_empty() {
        count += 1;
    }
    if filters.status != "all" {
        count += 1;
    }
    if filters.possession != "any" {
        count += 1;
    }
    if filters.sort != "featured" {
        count += 1;
    }
    count + filters.amenities.len()
}

#[cfg(test)]
mod tests {
    use super::{
        CATALOGUE_PAGE_SIZE, Filters, active_filter_count, catalogue_url, paginate, parse_filters,
        results, serialize_filters,
    };
    use crate::json;

    const FIXTURE: &str = include_str!("../../../fixtures/search.json");

    #[test]
    fn catalogue_queries_match_the_reference_fixture() {
        let fixture = json::parse(FIXTURE).expect("search fixture parses");
        for case in fixture.list("queries") {
            let filters = parse_filters(case.s("query"));
            let actual: Vec<&str> = results(&filters)
                .iter()
                .map(|listing| listing.id())
                .collect();
            let expected: Vec<&str> = case
                .list("resultIds")
                .iter()
                .filter_map(json::Value::as_str)
                .collect();
            assert_eq!(actual, expected, "query {}", case.s("query"));

            let page = paginate(&results(&filters), filters.page);
            let expected_page: Vec<&str> = case
                .list("pageIds")
                .iter()
                .filter_map(json::Value::as_str)
                .collect();
            let actual_page: Vec<&str> = page.items.iter().map(|listing| listing.id()).collect();
            assert_eq!(actual_page, expected_page, "page {}", case.s("query"));
            assert_eq!(page.total_pages, case.i("totalPages") as usize);
            assert_eq!(page.current_page, case.i("currentPage") as usize);
            assert_eq!(serialize_filters(&filters), case.s("serialized"));
            assert_eq!(catalogue_url("/properties", &filters), case.s("url"));
        }
    }

    #[test]
    fn defaults_survive_a_round_trip() {
        let defaults = Filters::default();
        assert_eq!(serialize_filters(&defaults), "");
        assert_eq!(catalogue_url("/properties", &defaults), "/properties");
        assert_eq!(active_filter_count(&defaults), 0);
        assert_eq!(parse_filters(""), defaults);
        assert_eq!(CATALOGUE_PAGE_SIZE, 6);
    }

    #[test]
    fn invalid_values_fall_back_to_defaults() {
        let filters = parse_filters("sort=nope&view=table&page=0&min=-5&amenities=bogus,parking");
        assert_eq!(filters.sort, "featured");
        assert_eq!(filters.view, "grid");
        assert_eq!(filters.page, 1);
        assert_eq!(filters.min_price, "");
        assert_eq!(filters.amenities, vec!["parking"]);
    }

    #[test]
    fn pagination_clamps_out_of_range_pages() {
        let all = results(&Filters::default());
        let page = paginate(&all, 99);
        assert_eq!(page.current_page, page.total_pages);
        assert!(!page.items.is_empty());
        assert_eq!(
            page.items.len(),
            all.len() - (page.total_pages - 1) * CATALOGUE_PAGE_SIZE
        );
    }
}
