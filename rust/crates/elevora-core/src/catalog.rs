//! Embedded catalogue and typed views over the exported fixtures.
//!
//! `fixtures/catalog.json` is generated from the TypeScript reference by
//! `rust/fixtures/export-fixtures.ts`. This module never invents records: every
//! listing, project, unit, room, floor plan and editorial string comes from
//! that single authoritative source.

use std::sync::OnceLock;

use crate::json::{self, Value};

const CATALOG_JSON: &str = include_str!("../../../fixtures/catalog.json");

/// Parsed catalogue fixture. Parsing happens once per process.
pub struct Catalog {
    root: Value,
}

/// Returns the process-wide catalogue.
///
/// # Panics
/// Panics only when the committed fixture is corrupt, which the test suite
/// guards (`catalog_parses`).
#[must_use]
pub fn catalog() -> &'static Catalog {
    static CATALOG: OnceLock<Catalog> = OnceLock::new();
    CATALOG.get_or_init(|| Catalog {
        root: json::parse(CATALOG_JSON).unwrap_or(Value::Obj(Vec::new())),
    })
}

impl Catalog {
    #[must_use]
    pub fn raw(&self) -> &Value {
        &self.root
    }

    #[must_use]
    pub fn site(&self) -> &Value {
        self.root.get("site").unwrap_or(&self.root)
    }

    #[must_use]
    pub fn labels(&self) -> &Value {
        self.root.get("labels").unwrap_or(&self.root)
    }

    #[must_use]
    pub fn content(&self) -> &Value {
        self.root.get("content").unwrap_or(&self.root)
    }

    #[must_use]
    pub fn listings(&self) -> &[Value] {
        self.root.list("listings")
    }

    #[must_use]
    pub fn projects(&self) -> &[Value] {
        self.root.list("projects")
    }

    #[must_use]
    pub fn floor_plans(&self) -> &[Value] {
        self.root.list("floorPlans")
    }

    #[must_use]
    pub fn listing_by_slug(&self, slug: &str) -> Option<Listing<'_>> {
        self.listings()
            .iter()
            .find(|value| value.s("slug") == slug)
            .map(Listing::new)
    }

    #[must_use]
    pub fn listing_by_id(&self, id: &str) -> Option<Listing<'_>> {
        self.listings()
            .iter()
            .find(|value| value.s("id") == id)
            .map(Listing::new)
    }

    #[must_use]
    pub fn project_by_slug(&self, slug: &str) -> Option<Project<'_>> {
        self.projects()
            .iter()
            .find(|value| value.s("slug") == slug)
            .map(Project::new)
    }

    #[must_use]
    pub fn project_by_id(&self, id: &str) -> Option<Project<'_>> {
        self.projects()
            .iter()
            .find(|value| value.s("id") == id)
            .map(Project::new)
    }

    #[must_use]
    pub fn featured_listings(&self) -> Vec<Listing<'_>> {
        self.listings()
            .iter()
            .filter(|value| value.b("featured"))
            .map(Listing::new)
            .collect()
    }

    #[must_use]
    pub fn localities(&self) -> Vec<String> {
        let mut names: Vec<String> = self
            .listings()
            .iter()
            .map(|value| {
                value
                    .get("location")
                    .map_or("", |location| location.s("locality"))
                    .to_string()
            })
            .collect();
        names.sort();
        names.dedup();
        names
    }

    #[must_use]
    pub fn detail_for(&self, listing_id: &str) -> Option<ListingDetail<'_>> {
        self.root
            .list("listingDetails")
            .iter()
            .find(|value| value.s("listingId") == listing_id)
            .map(ListingDetail::new)
    }

    #[must_use]
    pub fn floor_plan(&self, id: &str) -> Option<&Value> {
        self.floor_plans().iter().find(|value| value.s("id") == id)
    }

    /// Resolves the dimensioned floor plan a listing should show, mirroring
    /// `resolveFloorPlanIdForListing` in the TypeScript reference.
    #[must_use]
    pub fn floor_plan_for_listing(&self, listing: Listing<'_>) -> &Value {
        let bedrooms = listing.bedrooms();
        let category = listing.category();
        let wanted = match category {
            "penthouse" => "penthouse-sky",
            "premium-villa" | "gated-community" => {
                if bedrooms.unwrap_or(4) >= 4 {
                    "4bhk-grand"
                } else {
                    "duplex-atelier"
                }
            }
            "residential-plot" | "commercial-property" => "2bhk-classic",
            _ => match bedrooms.unwrap_or(3) {
                bedrooms if bedrooms <= 1 => "1bhk-compact",
                2 => "2bhk-classic",
                4 => "4bhk-grand",
                _ => "3bhk-signature",
            },
        };
        self.floor_plan(wanted)
            .or_else(|| self.floor_plans().get(2))
            .unwrap_or(&Value::Null)
    }

    /// Floor plan id for a generated inventory unit, mirroring
    /// `resolveFloorPlanIdForInventoryUnit`.
    #[must_use]
    pub fn floor_plan_for_inventory_unit(&self, sequence: u32, configuration: &str) -> &Value {
        let wanted = if configuration.to_lowercase().contains("sky residence") {
            "penthouse-sky"
        } else if sequence == 1 {
            "2bhk-classic"
        } else if sequence == 4 {
            "4bhk-grand"
        } else {
            "3bhk-signature"
        };
        self.floor_plan(wanted)
            .or_else(|| self.floor_plans().get(2))
            .unwrap_or(&Value::Null)
    }

    #[must_use]
    pub fn testimonials(&self) -> &[Value] {
        self.content().list("testimonials")
    }

    #[must_use]
    pub fn faq(&self) -> &[Value] {
        self.content().list("faq")
    }

    #[must_use]
    pub fn amenity_showcase(&self) -> &[Value] {
        self.content().list("amenities")
    }

    #[must_use]
    pub fn location_advantages(&self) -> &[Value] {
        self.content().list("locationAdvantages")
    }

    #[must_use]
    pub fn nav_links(&self) -> &[Value] {
        self.site().list("primaryNav")
    }

    #[must_use]
    pub fn tool_links(&self) -> &[Value] {
        self.site().list("toolNav")
    }

    #[must_use]
    pub fn legal_links(&self) -> &[Value] {
        self.site().list("legalNav")
    }

    #[must_use]
    pub fn home_section_links(&self) -> &[Value] {
        self.site().list("homeSections")
    }

    #[must_use]
    pub fn categories(&self) -> &[Value] {
        self.site().list("categories")
    }

    #[must_use]
    pub fn possession_options(&self) -> &[Value] {
        self.labels().list("possessionOptions")
    }

    #[must_use]
    pub fn time_slots(&self) -> Vec<TimeSlot<'_>> {
        let booking = self.labels().get("booking");
        let slots: &[Value] = booking.map_or(&[], |value| value.list("timeSlots"));
        slots
            .iter()
            .map(|value| TimeSlot {
                id: value.s("id"),
                label: value.s("label"),
            })
            .collect()
    }

    #[must_use]
    pub fn booking_rule(&self, key: &str) -> i64 {
        self.labels()
            .get("booking")
            .map_or(0, |booking| booking.i(key))
    }

    #[must_use]
    pub fn label(&self, group: &str, key: &str) -> String {
        self.labels()
            .get(group)
            .and_then(|value| value.get(key))
            .and_then(Value::as_str)
            .unwrap_or(key)
            .to_string()
    }
}

/// Virtual-tour display preferences (ids validated against the fixture).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct TourPreferences {
    pub wall: String,
    pub flooring: String,
    pub furniture: String,
    pub lighting: String,
}

impl Default for TourPreferences {
    fn default() -> Self {
        Self {
            wall: "ivory".to_string(),
            flooring: "italian-marble".to_string(),
            furniture: "modern".to_string(),
            lighting: "morning".to_string(),
        }
    }
}

impl TourPreferences {
    /// Reads preferences from query values, falling back to the reference defaults.
    #[must_use]
    pub fn from_query(get: impl Fn(&str, &str) -> String) -> Self {
        let defaults = Self::default();
        let pick = |group: &str, key: &str, fallback: &str| {
            let candidate = get(key, fallback);
            if catalog()
                .labels()
                .get("tour")
                .and_then(|tour| tour.get(group))
                .and_then(|options| options.get(&candidate))
                .is_some()
            {
                candidate
            } else {
                fallback.to_string()
            }
        };
        Self {
            wall: pick("wallColors", "wall", &defaults.wall),
            flooring: pick("flooring", "flooring", &defaults.flooring),
            furniture: pick("furniture", "furniture", &defaults.furniture),
            lighting: pick("lighting", "lighting", &defaults.lighting),
        }
    }
}

/// One line of an illustrative interior customisation estimate.
pub struct EstimateLine {
    pub label: &'static str,
    pub description: String,
    pub amount_inr: i64,
}

/// Result of [`customization_estimate`].
pub struct Estimate {
    pub area_sqft: f64,
    pub lines: Vec<EstimateLine>,
    pub total_inr: i64,
}

fn tour_option(group: &str, key: &str) -> Option<&'static Value> {
    catalog()
        .labels()
        .get("tour")
        .and_then(|tour| tour.get(group))
        .and_then(|options| options.get(key))
}

fn option_field(group: &str, key: &str, field: &str) -> String {
    tour_option(group, key)
        .map(|option| option.s(field).to_string())
        .unwrap_or_else(|| key.to_string())
}

fn option_rate(group: &str, key: &str) -> f64 {
    tour_option(group, key).map_or(0.0, |option| option.n("rateSqft"))
}

/// Mirrors `getCustomizationEstimate`: unrounded rates, rounded line amounts.
#[must_use]
pub fn customization_estimate(plan: &Value, preferences: &TourPreferences) -> Estimate {
    let area = plan.n("carpetAreaSqft");
    let wall = option_field("wallColors", &preferences.wall, "label");
    let flooring = option_field("flooring", &preferences.flooring, "label");
    let furniture = option_field("furniture", &preferences.furniture, "label");
    let lighting = option_field("lighting", &preferences.lighting, "label");
    let configuration = plan.s("configuration");
    let lines = vec![
        EstimateLine {
            label: "Wall finish",
            description: format!(
                "{} · {} sq. ft. wall allowance",
                wall,
                crate::money::format_count(area * 2.4)
            ),
            amount_inr: (area * 2.4 * option_rate("wallColors", &preferences.wall)).round() as i64,
        },
        EstimateLine {
            label: "Flooring",
            description: format!(
                "{} · {} sq. ft.",
                flooring,
                crate::money::format_count(area)
            ),
            amount_inr: (area * option_rate("flooring", &preferences.flooring)).round() as i64,
        },
        EstimateLine {
            label: "Furniture package",
            description: format!("{furniture} · {configuration} package allowance"),
            amount_inr: (area * option_rate("furniture", &preferences.furniture)).round() as i64,
        },
        EstimateLine {
            label: "Lighting scene",
            description: format!("{lighting} · fixtures and scene allowance"),
            amount_inr: (area * option_rate("lighting", &preferences.lighting)).round() as i64,
        },
    ];
    let total_inr = lines.iter().map(|line| line.amount_inr).sum();
    Estimate {
        area_sqft: area,
        lines,
        total_inr,
    }
}

/// Tour display name for a room, mirroring `getTourRoomLabel`.
#[must_use]
pub fn tour_room_label(room: &Value) -> String {
    catalog()
        .labels()
        .get("tour")
        .and_then(|tour| tour.get("roomLabels"))
        .and_then(|labels| labels.get(room.s("id")))
        .and_then(Value::as_str)
        .map_or_else(|| room.s("name").to_string(), ToString::to_string)
}

/// Features shown for a room, mirroring `getTourRoomFeatures`.
#[must_use]
pub fn tour_room_features(room: &Value) -> Vec<String> {
    catalog()
        .labels()
        .get("tour")
        .and_then(|tour| tour.get("roomFeatures"))
        .and_then(|features| features.get(room.s("id")))
        .and_then(Value::as_arr)
        .map(|features| {
            features
                .iter()
                .filter_map(Value::as_str)
                .map(ToString::to_string)
                .collect()
        })
        .unwrap_or_else(|| {
            vec![
                "Dimensioned space".to_string(),
                "Natural/artificial lighting".to_string(),
            ]
        })
}

/// Ordered tour room ids for a plan, mirroring `getTourRooms`.
#[must_use]
pub fn tour_room_order(plan: &Value) -> Vec<String> {
    catalog()
        .labels()
        .get("tour")
        .and_then(|tour| tour.get("roomOrder"))
        .and_then(|order| order.get(plan.s("id")))
        .and_then(Value::as_arr)
        .map(|order| {
            order
                .iter()
                .filter_map(Value::as_str)
                .map(ToString::to_string)
                .collect()
        })
        .unwrap_or_default()
}

/// Rooms physically connected to `room_id`, mirroring `getConnectedRoomIds`.
#[must_use]
pub fn tour_connections(plan: &Value, room_id: &str) -> Vec<String> {
    catalog()
        .labels()
        .get("tour")
        .and_then(|tour| tour.get("connections"))
        .and_then(|connections| connections.get(plan.s("id")))
        .and_then(|connections| connections.get(room_id))
        .and_then(Value::as_arr)
        .map(|rooms| {
            rooms
                .iter()
                .filter_map(Value::as_str)
                .map(ToString::to_string)
                .collect()
        })
        .unwrap_or_default()
}

/// `18 ft × 16 ft` style label mirroring `getRoomDimensionLabel`.
#[must_use]
pub fn room_dimension_label(room: &Value) -> String {
    fn format(value: f64) -> String {
        let feet = value.floor();
        let inches = ((value - feet) * 12.0).round();
        if inches == 0.0 {
            format!("{} ft", feet as i64)
        } else if inches == 12.0 {
            format!("{} ft", feet as i64 + 1)
        } else {
            format!("{} ft {} in", feet as i64, inches as i64)
        }
    }
    let rect = room.get("rect");
    let width = rect.map_or(0.0, |rect| rect.n("width"));
    let depth = rect.map_or(0.0, |rect| rect.n("depth"));
    format!("{} × {}", format(width), format(depth))
}

/// Carpet area of a single room rect, rounded to two decimals.
#[must_use]
pub fn room_area_sqft(room: &Value) -> f64 {
    room.get("rect").map_or(0.0, |rect| {
        (rect.n("width") * rect.n("depth") * 100.0).round() / 100.0
    })
}

/// Customisation disclaimer from the fixture.
#[must_use]
pub fn customization_disclaimer() -> String {
    catalog()
        .labels()
        .get("tour")
        .and_then(|tour| tour.get("disclaimer"))
        .and_then(Value::as_str)
        .unwrap_or_default()
        .to_string()
}

/// `id`/`label` pair for a booking slot.
pub struct TimeSlot<'a> {
    pub id: &'a str,
    pub label: &'a str,
}

#[derive(Clone, Copy)]
pub struct Image<'a>(&'a Value);

impl<'a> Image<'a> {
    #[must_use]
    pub fn src(self) -> &'a str {
        self.0.s("src")
    }

    #[must_use]
    pub fn alt(self) -> &'a str {
        self.0.s("alt")
    }
}

pub struct Location<'a>(&'a Value);

impl<'a> Location<'a> {
    #[must_use]
    pub fn locality(self) -> &'a str {
        self.0.s("locality")
    }

    #[must_use]
    pub fn city(self) -> &'a str {
        self.0.s("city")
    }

    #[must_use]
    pub fn state(self) -> &'a str {
        self.0.s("state")
    }

    #[must_use]
    pub fn postal_code(self) -> &'a str {
        self.0.s("postalCode")
    }

    #[must_use]
    pub fn lat(self) -> f64 {
        self.0
            .get("coordinates")
            .map_or(0.0, |value| value.n("lat"))
    }

    #[must_use]
    pub fn lng(self) -> f64 {
        self.0
            .get("coordinates")
            .map_or(0.0, |value| value.n("lng"))
    }
}

/// Read-only view of a listing.
#[derive(Clone, Copy)]
pub struct Listing<'a>(&'a Value);

impl<'a> Listing<'a> {
    #[must_use]
    pub fn new(value: &'a Value) -> Self {
        Self(value)
    }

    #[must_use]
    pub fn raw(self) -> &'a Value {
        self.0
    }

    #[must_use]
    pub fn id(self) -> &'a str {
        self.0.s("id")
    }

    #[must_use]
    pub fn slug(self) -> &'a str {
        self.0.s("slug")
    }

    #[must_use]
    pub fn title(self) -> &'a str {
        self.0.s("title")
    }

    #[must_use]
    pub fn category(self) -> &'a str {
        self.0.s("category")
    }

    #[must_use]
    pub fn status(self) -> &'a str {
        self.0.s("status")
    }

    #[must_use]
    pub fn price(self) -> f64 {
        self.0.n("priceInr")
    }

    #[must_use]
    pub fn price_inr(self) -> i64 {
        self.price() as i64
    }

    #[must_use]
    pub fn area(self) -> f64 {
        self.0.n("areaSqft")
    }

    #[must_use]
    pub fn bedrooms(self) -> Option<i64> {
        self.0.get("bedrooms").and_then(Value::as_i64)
    }

    #[must_use]
    pub fn bathrooms(self) -> Option<i64> {
        self.0.get("bathrooms").and_then(Value::as_i64)
    }

    #[must_use]
    pub fn summary(self) -> &'a str {
        self.0.s("summary")
    }

    #[must_use]
    pub fn description(self) -> &'a str {
        self.0.s("description")
    }

    #[must_use]
    pub fn image(self) -> Image<'a> {
        Image(self.0.get("image").unwrap_or(&Value::Null))
    }

    #[must_use]
    pub fn gallery(self) -> Vec<Image<'a>> {
        self.0.list("gallery").iter().map(Image).collect()
    }

    #[must_use]
    pub fn features(self) -> Vec<&'a str> {
        self.0
            .list("features")
            .iter()
            .filter_map(Value::as_str)
            .collect()
    }

    #[must_use]
    pub fn amenity_ids(self) -> Vec<&'a str> {
        self.0
            .list("amenities")
            .iter()
            .filter_map(Value::as_str)
            .collect()
    }

    #[must_use]
    pub fn location(self) -> Location<'a> {
        Location(self.0.get("location").unwrap_or(&Value::Null))
    }

    #[must_use]
    pub fn construction_status(self) -> &'a str {
        self.0.s("constructionStatus")
    }

    #[must_use]
    pub fn possession_date(self) -> Option<&'a str> {
        self.0.get("possessionDate").and_then(Value::as_str)
    }

    #[must_use]
    pub fn possession_label(self) -> &'a str {
        self.0.s("possessionLabel")
    }

    #[must_use]
    pub fn project_id(self) -> &'a str {
        self.0.s("projectId")
    }

    #[must_use]
    pub fn unit_id(self) -> Option<&'a str> {
        self.0.get("unitId").and_then(Value::as_str)
    }

    #[must_use]
    pub fn featured(self) -> bool {
        self.0.b("featured")
    }

    #[must_use]
    pub fn path(self) -> String {
        format!("/properties/{}", self.slug())
    }

    /// Carpet area estimate used by the compare table.
    #[must_use]
    pub fn carpet_area(self) -> f64 {
        match self.category() {
            "residential-plot" => self.area(),
            "commercial-property" => crate::money::round_half_away(self.area() * 0.84),
            _ => crate::money::round_half_away(self.area() * 0.78),
        }
    }

    #[must_use]
    pub fn price_per_sqft(self) -> f64 {
        if self.area() <= 0.0 {
            0.0
        } else {
            self.price() / self.area()
        }
    }
}

#[derive(Clone, Copy)]
pub struct Project<'a>(&'a Value);

impl<'a> Project<'a> {
    #[must_use]
    pub fn new(value: &'a Value) -> Self {
        Self(value)
    }

    #[must_use]
    pub fn raw(self) -> &'a Value {
        self.0
    }

    #[must_use]
    pub fn id(self) -> &'a str {
        self.0.s("id")
    }

    #[must_use]
    pub fn slug(self) -> &'a str {
        self.0.s("slug")
    }

    #[must_use]
    pub fn name(self) -> &'a str {
        self.0.s("name")
    }

    #[must_use]
    pub fn category(self) -> &'a str {
        self.0.s("category")
    }

    #[must_use]
    pub fn status(self) -> &'a str {
        self.0.s("status")
    }

    #[must_use]
    pub fn summary(self) -> &'a str {
        self.0.s("summary")
    }

    #[must_use]
    pub fn image(self) -> Image<'a> {
        Image(self.0.get("image").unwrap_or(&Value::Null))
    }

    #[must_use]
    pub fn location(self) -> Location<'a> {
        Location(self.0.get("location").unwrap_or(&Value::Null))
    }

    #[must_use]
    pub fn listing_ids(self) -> Vec<&'a str> {
        self.0
            .list("listingIds")
            .iter()
            .filter_map(Value::as_str)
            .collect()
    }

    #[must_use]
    pub fn tower_ids(self) -> Vec<&'a str> {
        self.0
            .list("towerIds")
            .iter()
            .filter_map(Value::as_str)
            .collect()
    }

    #[must_use]
    pub fn path(self) -> String {
        format!("/projects/{}", self.slug())
    }
}

#[derive(Clone, Copy)]
pub struct ListingDetail<'a>(&'a Value);

impl<'a> ListingDetail<'a> {
    #[must_use]
    pub fn new(value: &'a Value) -> Self {
        Self(value)
    }

    #[must_use]
    pub fn raw(self) -> &'a Value {
        self.0
    }

    #[must_use]
    pub fn published_at(self) -> &'a str {
        self.0.s("publishedAt")
    }

    #[must_use]
    pub fn updated_at(self) -> &'a str {
        self.0.s("updatedAt")
    }

    #[must_use]
    pub fn brochure(self) -> &'a str {
        self.0.s("brochureFile")
    }

    #[must_use]
    pub fn master_plan(self) -> &'a str {
        self.0.s("masterPlanFile")
    }

    #[must_use]
    pub fn supports_3d(self) -> bool {
        self.0.b("supports3d")
    }

    #[must_use]
    pub fn construction_progress(self) -> i64 {
        self.0.i("constructionProgress")
    }

    #[must_use]
    pub fn specifications(self) -> &'a [Value] {
        self.0.list("specifications")
    }

    #[must_use]
    pub fn landmarks(self) -> &'a [Value] {
        self.0.list("landmarks")
    }

    #[must_use]
    pub fn payment_plan(self) -> &'a [Value] {
        self.0.list("paymentPlan")
    }

    #[must_use]
    pub fn construction_stages(self) -> &'a [Value] {
        self.0.list("constructionStages")
    }

    #[must_use]
    pub fn agent(self) -> Option<&'a Value> {
        self.0.get("agent")
    }
}

/// Unit (apartment) view from the seed data — distinct from the generated
/// 240-home Sky Gardens inventory.
#[derive(Clone, Copy)]
pub struct Unit<'a>(&'a Value);

impl<'a> Unit<'a> {
    #[must_use]
    pub fn new(value: &'a Value) -> Self {
        Self(value)
    }

    #[must_use]
    pub fn id(self) -> &'a str {
        self.0.s("id")
    }

    #[must_use]
    pub fn listing_id(self) -> Option<&'a str> {
        self.0.get("listingId").and_then(Value::as_str)
    }
}

#[must_use]
pub fn units() -> Vec<Unit<'static>> {
    catalog().root.list("units").iter().map(Unit::new).collect()
}

#[cfg(test)]
mod tests {
    use super::{catalog, units};
    use crate::json::Value;

    #[test]
    fn catalog_parses_and_matches_the_reference_counts() {
        let catalog = catalog();
        assert_eq!(catalog.listings().len(), 15);
        assert_eq!(catalog.projects().len(), 16);
        assert_eq!(units().len(), 9);
        assert_eq!(catalog.floor_plans().len(), 6);
        assert_eq!(catalog.root.list("rooms").len(), 46);
        assert_eq!(catalog.root.list("listingDetails").len(), 15);
    }

    #[test]
    fn routes_resolve_by_slug_and_id() {
        let catalog = catalog();
        let listing = catalog
            .listing_by_slug("aurum-sky-1204-gachibowli")
            .expect("listing exists");
        assert_eq!(listing.id(), "listing-aurum-sky-1204");
        assert_eq!(listing.title(), "The Aurum Sky Residences · 1204");
        assert_eq!(listing.price_inr(), 28_500_000);
        assert_eq!(listing.bedrooms(), Some(3));
        assert_eq!(listing.path(), "/properties/aurum-sky-1204-gachibowli");
        assert!(catalog.listing_by_slug("missing").is_none());
    }

    #[test]
    fn keeps_demo_units_distinct_from_the_generated_inventory() {
        let catalog = catalog();
        let seed_units: Vec<&str> = units().iter().map(|unit| unit.id()).collect();
        assert!(seed_units.contains(&"unit-aurum-sky-a-1204"));
        assert!(!seed_units.contains(&"A-12-03"));
        assert_eq!(
            catalog
                .project_by_slug("elevora-sky-gardens")
                .map(super::Project::id),
            Some("project-elevora-sky-gardens")
        );
    }

    #[test]
    fn tour_metadata_and_estimates_match_the_reference() {
        let catalog = catalog();
        let plan = catalog.floor_plan("3bhk-signature").expect("plan");
        let preferences = super::TourPreferences::default();
        let estimate = super::customization_estimate(plan, &preferences);
        assert_eq!(estimate.area_sqft, plan.n("carpetAreaSqft"));
        assert_eq!(estimate.lines.len(), 4);
        assert_eq!(
            estimate.total_inr,
            estimate
                .lines
                .iter()
                .map(|line| line.amount_inr)
                .sum::<i64>()
        );
        // Italian marble at ₹420/sq. ft. over the carpet area, rounded.
        assert_eq!(
            estimate.lines[1].amount_inr,
            (estimate.area_sqft * 420.0).round() as i64
        );
        let room = plan
            .get("rooms")
            .and_then(Value::as_arr)
            .and_then(|rooms| rooms.iter().find(|room| room.s("id") == "living"))
            .expect("living room");
        assert_eq!(super::tour_room_label(room), "Living Room");
        assert!(super::tour_room_features(room).contains(&"Media wall".to_string()));
        assert_eq!(super::room_dimension_label(room), "22 ft × 12 ft");
        assert!(super::tour_room_order(plan).contains(&"living".to_string()));
        assert!(!super::tour_connections(plan, "living").is_empty());
        assert!(!super::customization_disclaimer().is_empty());
    }

    #[test]
    fn resolves_floor_plans_the_way_the_reference_does() {
        let catalog = catalog();
        let listing = catalog
            .listing_by_slug("aurum-sky-1204-gachibowli")
            .expect("listing");
        assert_eq!(
            catalog.floor_plan_for_listing(listing).s("id"),
            "3bhk-signature"
        );
        let plot = catalog
            .listing_by_slug("eden-gardens-plot-18-shamirpet")
            .expect("plot listing");
        assert_eq!(catalog.floor_plan_for_listing(plot).s("id"), "2bhk-classic");
        assert_eq!(
            catalog
                .floor_plan_for_inventory_unit(3, "3 BHK Premium")
                .s("id"),
            "3bhk-signature"
        );
        assert_eq!(
            catalog
                .floor_plan_for_inventory_unit(4, "4 BHK Sky Residence")
                .s("id"),
            "penthouse-sky"
        );
    }
}
