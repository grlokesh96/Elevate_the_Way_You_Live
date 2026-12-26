//! Property catalogue and detail pages.

use elevora_core::catalog::{Listing, catalog};
use elevora_core::json::Value;
use elevora_core::money::{format_area, format_crore, format_inr, format_price_filter_label};
use elevora_core::search::{self, CATALOGUE_PAGE_SIZE, Filters, SORTS, active_filter_count};

use crate::cards::{listing_price, listing_status_label, listing_title, property_card};
use crate::context::{Ctx, Page};
use crate::html::{classes, escape};
use crate::map;
use crate::ui::{breadcrumbs, container, eyebrow, section_heading};

/// `/properties` — grid, list and map views over one filtered result set.
#[must_use]
pub fn catalogue(ctx: &Ctx<'_>) -> Page {
    let filters = search::parse_filters(&ctx.raw_query);
    let results = search::results(&filters);
    let page = search::paginate(&results, filters.page);
    let catalog = catalog();

    let cards = page
        .items
        .iter()
        .map(|listing| property_card(ctx.overlay, *listing, &filters.view))
        .collect::<Vec<_>>()
        .join("");

    let mut category_options = String::new();
    for category in catalog.categories() {
        let id = category.as_str().unwrap_or("");
        category_options.push_str(&format!(
            r##"<option value="{id}"{selected}>{label}</option>"##,
            id = escape(id),
            selected = if filters.category == id {
                " selected"
            } else {
                ""
            },
            label = escape(&catalog.label("categoryLabels", id)),
        ));
    }
    let mut location_options = String::new();
    for locality in catalog.localities() {
        location_options.push_str(&format!(
            r##"<option value="{value}"{selected}>{value}</option>"##,
            value = escape(&locality),
            selected = if filters.location == locality {
                " selected"
            } else {
                ""
            },
        ));
    }
    let mut possession_options = String::new();
    for option in catalog.possession_options() {
        let value = option.s("value");
        possession_options.push_str(&format!(
            r##"<option value="{value}"{selected}>{label}</option>"##,
            value = escape(value),
            selected = if filters.possession == value {
                " selected"
            } else {
                ""
            },
            label = escape(option.s("label")),
        ));
    }
    let mut amenity_checks = String::new();
    for amenity in catalog
        .labels()
        .get("amenityIds")
        .and_then(Value::as_arr)
        .into_iter()
        .flatten()
    {
        let id = amenity.as_str().unwrap_or("");
        let checked = if filters.amenities.iter().any(|active| active == id) {
            " checked"
        } else {
            ""
        };
        amenity_checks.push_str(&format!(
            r##"<label class="flex items-center gap-2 text-xs text-charcoal/70"><input type="checkbox" name="amenity" value="{id}"{checked} data-amenity />{label}</label>"##,
            id = escape(id),
            checked = checked,
            label = escape(&catalog.label("amenities", id)),
        ));
    }

    let mut view_links = String::new();
    for (view, label) in [("grid", "Grid"), ("list", "List"), ("map", "Map")] {
        let mut next = filters.clone();
        next.view = view.to_string();
        next.page = 1;
        view_links.push_str(&format!(
            r##"<a href="{href}" class="{classes}"{current}>{label}</a>"##,
            href = escape(&search::catalogue_url("/properties", &next)),
            classes = classes(&[
                "inline-flex h-10 items-center px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors",
                if filters.view == view {
                    "bg-midnight text-ivory"
                } else {
                    "border border-midnight/20 text-midnight hover:border-midnight"
                }
            ]),
            current = if filters.view == view { " aria-current=\"true\"" } else { "" },
            label = label,
        ));
    }

    let mut sort_options = String::new();
    for (id, label) in SORTS {
        sort_options.push_str(&format!(
            r##"<option value="{id}"{selected}>{label}</option>"##,
            id = id,
            selected = if filters.sort == id { " selected" } else { "" },
            label = escape(label),
        ));
    }

    let map_view = if filters.view == "map" {
        let markers = page
            .items
            .iter()
            .map(|listing| {
                Value::obj(vec![
                    ("name", Value::str(listing_title(ctx.overlay, *listing))),
                    (
                        "category",
                        Value::str(listing.location().locality().to_string()),
                    ),
                    (
                        "travelTime",
                        Value::str(format_crore(listing_price(ctx.overlay, *listing))),
                    ),
                    (
                        "coordinates",
                        Value::obj(vec![
                            ("lat", Value::num(listing.location().lat())),
                            ("lng", Value::num(listing.location().lng())),
                        ]),
                    ),
                ])
            })
            .collect::<Vec<_>>();
        format!(
            r##"<div data-map data-map-fallback="schematic" class="mt-8 border border-midnight/12 bg-white p-4">{}</div>"##,
            map::schematic(&markers)
        )
    } else {
        String::new()
    };

    let mut pagination = String::new();
    if page.total_pages > 1 {
        let mut links = String::new();
        for number in 1..=page.total_pages {
            let mut next = filters.clone();
            next.page = number;
            links.push_str(&format!(
                r##"<a href="{href}" class="{classes}"{current} aria-label="Page {number}">{number}</a>"##,
                href = escape(&search::catalogue_url("/properties", &next)),
                classes = classes(&[
                    "inline-flex h-10 w-10 items-center justify-center border font-sans text-xs",
                    if number == page.current_page {
                        "border-midnight bg-midnight text-ivory"
                    } else {
                        "border-midnight/20 text-midnight hover:border-midnight"
                    }
                ]),
                current = if number == page.current_page { " aria-current=\"page\"" } else { "" },
                number = number,
            ));
        }
        pagination = format!(
            r##"<nav aria-label="Catalogue pagination" class="mt-12 flex items-center justify-between gap-6 border-t border-midnight/12 pt-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Page {current} of {total} · {count} results</p><div class="flex items-center gap-2">{links}</div></nav>"##,
            current = page.current_page,
            total = page.total_pages,
            count = results.len(),
            links = links,
        );
    }

    let empty_state = if results.is_empty() {
        r##"<div class="mt-12 border border-midnight/12 bg-white p-10 text-center">
  <h2 class="font-display text-3xl">No residences match those filters.</h2>
  <p class="mx-auto mt-4 max-w-lg text-sm leading-7 text-charcoal/70">Try widening the budget, clearing amenities, or choosing a different micro-market. The demonstration catalogue contains 15 fictional listings.</p>
  <a href="/properties" class="mt-6 inline-flex h-12 items-center bg-midnight px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory">Clear all filters</a>
</div>"##.to_string()
    } else {
        String::new()
    };

    let hidden_filters = format!(
        r##"<input type="hidden" name="sort" value="{sort}" /><input type="hidden" name="view" value="{view}" />"##,
        sort = escape(&filters.sort),
        view = escape(&filters.view)
    );

    let body = format!(
        r##"<main id="main-content">
<section class="border-b border-midnight/10 bg-midnight pb-16 pt-36 text-ivory sm:pt-44">
  {hero}
</section>
<section class="bg-ivory py-14 sm:py-20">
  {filters_panel}
  <div class="mt-10">
    {results}
  </div>
  {pagination}
</section>
</main>"##,
        hero = container(
            &format!(
                r##"<div class="max-w-3xl">{eyebrow}
<h1 class="mt-6 font-display text-[clamp(3rem,7vw,6rem)] leading-[0.96] [text-wrap:balance]">Find your Elevora address.</h1>
<p class="mt-6 max-w-2xl text-base leading-8 text-ivory/65">Fifteen fictional homes, plots and workplaces across Hyderabad. Filter by budget, configuration, possession and amenities; sort by price, newest or area; then save a local shortlist.</p>
<div class="mt-8 flex flex-wrap gap-3">
  <a href="/explore-3d" class="inline-flex h-12 items-center bg-champagne px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight">Explore Sky Gardens in 3D</a>
  <a href="/projects" class="inline-flex h-12 items-center border border-white/30 px-6 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory">View all projects</a>
</div></div>"##,
                eyebrow = eyebrow("Elevora · Property collection", "text-champagne"),
            ),
            "",
        ),
        filters_panel = container(
            &format!(
                r##"<div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
  <div>{heading}</div>
  <div class="flex flex-wrap items-center gap-2">
    <div class="flex items-center gap-2" role="group" aria-label="Result view">{view_links}</div>
    <form method="get" action="/properties" class="flex items-center gap-2">
      {hidden}
      <label for="sort" class="font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Sort</label>
      <select id="sort" name="sort" onchange="this.form.submit()" class="h-10 border border-midnight/20 bg-white px-3 font-sans text-xs">{sort_options}</select>
      <input type="hidden" name="q" value="{query}" />
    </form>
  </div>
</div>
<form method="get" action="/properties" class="mt-8 border border-midnight/12 bg-white p-6" role="search" aria-label="Filter properties" data-catalogue-filters>
  {hidden}
  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Search<input type="search" name="q" value="{query}" placeholder="Locality or keyword" class="h-11 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Location<select name="location" class="h-11 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal"><option value="all">All locations</option>{location_options}</select></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Type<select name="type" class="h-11 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal"><option value="all">All types</option>{category_options}</select></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Bedrooms<select name="beds" class="h-11 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal"><option value="any">Any</option><option value="2"{b2}>2+</option><option value="3"{b3}>3+</option><option value="4"{b4}>4+</option><option value="5"{b5}>5+</option></select></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Min price<input type="number" name="min" min="0" step="500000" value="{min}" class="h-11 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Max price<input type="number" name="max" min="0" step="500000" value="{max}" class="h-11 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Min area (sq. ft.)<input type="number" name="area" min="0" step="100" value="{area}" class="h-11 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Possession<select name="possession" class="h-11 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal">{possession_options}</select></label>
  </div>
  <fieldset class="mt-5"><legend class="font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Amenities</legend><div class="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">{amenities}</div></fieldset>
  <div class="mt-6 flex flex-wrap items-center gap-3">
    <button type="submit" class="inline-flex h-11 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Apply filters</button>
    <a href="/properties" class="inline-flex h-11 items-center border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Clear ({active} active)</a>
    <p class="font-sans text-[10px] uppercase tracking-[0.18em] text-stone">{count} of 15 results · page size {page_size}</p>
  </div>
  {chips}
</form>
{map_view}"##,
                heading = section_heading(
                    Some("The demonstration collection"),
                    "Search with intention.",
                    Some(
                        "Every property, price, image, configuration and contact detail is fictional."
                    ),
                    false
                ),
                view_links = view_links,
                hidden = hidden_filters,
                sort_options = sort_options,
                query = escape(&filters.query),
                location_options = location_options,
                category_options = category_options,
                b2 = if filters.bedrooms == "2" {
                    " selected"
                } else {
                    ""
                },
                b3 = if filters.bedrooms == "3" {
                    " selected"
                } else {
                    ""
                },
                b4 = if filters.bedrooms == "4" {
                    " selected"
                } else {
                    ""
                },
                b5 = if filters.bedrooms == "5" {
                    " selected"
                } else {
                    ""
                },
                min = escape(&filters.min_price),
                max = escape(&filters.max_price),
                area = escape(&filters.min_area),
                possession_options = possession_options,
                amenities = amenity_checks,
                active = active_filter_count(&filters),
                count = results.len(),
                page_size = CATALOGUE_PAGE_SIZE,
                chips = filter_chips(&filters),
                map_view = map_view,
            ),
            "",
        ),
        results = container(
            &format!(
                r##"<div class="{classes}">{cards}</div>{empty}"##,
                classes = if filters.view == "list" {
                    "grid gap-6"
                } else {
                    "grid gap-7 md:grid-cols-2 xl:grid-cols-3"
                },
                cards = cards,
                empty = empty_state,
            ),
            "",
        ),
        pagination = container(&pagination, ""),
    );

    Page::new(
        "Properties",
        "The complete Elevora demonstration catalogue: 15 fictional residences across Hyderabad with filters, sorting, map and detail pages.",
        body,
    )
    .with_canonical("/properties")
}

fn filter_chips(filters: &Filters) -> String {
    let mut chips = Vec::new();
    if !filters.query.is_empty() {
        chips.push(format!("“{}”", filters.query));
    }
    if filters.location != "all" {
        chips.push(filters.location.clone());
    }
    if filters.category != "all" {
        chips.push(catalog().label("categoryLabels", &filters.category));
    }
    if !filters.min_price.is_empty() {
        chips.push(format!(
            "from {}",
            format_price_filter_label(&filters.min_price)
        ));
    }
    if !filters.max_price.is_empty() {
        chips.push(format!(
            "to {}",
            format_price_filter_label(&filters.max_price)
        ));
    }
    if filters.bedrooms != "any" {
        chips.push(format!("{}+ bedrooms", filters.bedrooms));
    }
    if !filters.min_area.is_empty() {
        chips.push(format!("{}+ sq. ft.", filters.min_area));
    }
    if filters.possession != "any" {
        chips.push(format!("possession: {}", filters.possession));
    }
    for amenity in &filters.amenities {
        chips.push(catalog().label("amenities", amenity));
    }
    if chips.is_empty() {
        return String::new();
    }
    let items = chips
        .iter()
        .map(|chip| {
            format!(
                r##"<li class="border border-midnight/15 bg-ivory px-3 py-1 font-sans text-[10px] uppercase tracking-[0.16em] text-charcoal/70">{}</li>"##,
                escape(chip)
            )
        })
        .collect::<String>();
    format!(r##"<ul class="mt-4 flex flex-wrap gap-2" aria-label="Active filters">{items}</ul>"##)
}

/// `/properties/[slug]` — full detail page with gallery, 3D, EMI and brochure.
#[must_use]
pub fn detail(ctx: &Ctx<'_>, slug: &str) -> Option<Page> {
    let catalog = catalog();
    let listing = catalog.listing_by_slug(slug)?;
    let detail = catalog.detail_for(listing.id());
    let title = listing_title(ctx.overlay, listing);
    let price = listing_price(ctx.overlay, listing);
    let status = listing_status_label(ctx.overlay, listing);
    let gallery = listing.gallery();
    let primary = gallery.first().copied().unwrap_or_else(|| listing.image());
    let thumbs = gallery
        .iter()
        .enumerate()
        .map(|(index, image)| {
            format!(
                r##"<button type="button" data-gallery-thumb="{index}" class="relative aspect-[4/3] overflow-hidden border {border}" aria-label="Show image {number}: {alt}"><img src="{src}" alt="" loading="lazy" class="h-full w-full object-cover" width="240" height="180" /></button>"##,
                index = index,
                border = if index == 0 { "border-champagne" } else { "border-transparent" },
                number = index + 1,
                alt = escape(image.alt()),
                src = escape(image.src()),
            )
        })
        .collect::<String>();
    let slides = gallery
        .iter()
        .enumerate()
        .map(|(index, image)| {
            format!(
                r##"<figure data-gallery-slide="{index}" class="{classes}" {hidden}><img src="{src}" alt="{alt}" class="h-full w-full object-cover" width="1200" height="800" {loading} /><figcaption class="absolute bottom-3 left-4 right-4 text-[10px] uppercase tracking-[0.18em] text-ivory/70">{caption}</figcaption></figure>"##,
                index = index,
                classes = if index == 0 { "absolute inset-0" } else { "absolute inset-0 hidden" },
                hidden = "",
                src = escape(image.src()),
                alt = escape(image.alt()),
                loading = if index == 0 { "fetchpriority=\"high\"" } else { "loading=\"lazy\"" },
                caption = escape(&format!("{} / {} · illustrative fictional imagery", index + 1, gallery.len())),
            )
        })
        .collect::<String>();

    let features = listing
        .features()
        .iter()
        .map(|feature| {
            format!(
                r##"<li class="flex items-start gap-3 text-sm leading-7 text-charcoal/75"><span aria-hidden="true" class="mt-2.5 block h-1 w-1 shrink-0 bg-champagne"></span>{}</li>"##,
                escape(feature)
            )
        })
        .collect::<String>();
    let amenities = listing
        .amenity_ids()
        .iter()
        .map(|id| {
            format!(
                r##"<li class="border border-midnight/12 bg-white px-3 py-2 font-sans text-[10px] uppercase tracking-[0.16em] text-charcoal/70">{}</li>"##,
                escape(&catalog.label("amenities", id))
            )
        })
        .collect::<String>();

    let specifications = detail
        .map(|detail| {
            detail
                .specifications()
                .iter()
                .map(|spec| {
                    format!(
                        r##"<div class="border-b border-midnight/10 py-3"><dt class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">{group} · {label}</dt><dd class="mt-1 text-sm text-midnight">{value}</dd></div>"##,
                        group = escape(spec.s("group")),
                        label = escape(spec.s("label")),
                        value = escape(spec.s("value")),
                    )
                })
                .collect::<String>()
        })
        .unwrap_or_default();

    let landmarks = detail
        .map(|detail| {
            detail
                .landmarks()
                .iter()
                .map(|landmark| {
                    format!(
                        r##"<li class="flex items-baseline justify-between gap-4 border-b border-midnight/10 py-2.5 text-sm"><span class="text-charcoal/75">{name}</span><span class="font-sans text-[11px] text-midnight">{distance} km · {time}</span></li>"##,
                        name = escape(landmark.s("name")),
                        distance = escape(&crate::cards::number_label(landmark.n("distanceKm"))),
                        time = escape(landmark.s("travelTime")),
                    )
                })
                .collect::<String>()
        })
        .unwrap_or_default();

    let payment_plan = detail
        .map(|detail| {
            detail
                .payment_plan()
                .iter()
                .map(|milestone| {
                    format!(
                        r##"<li class="border border-midnight/12 bg-white p-4"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">{label}</p><p class="mt-2 font-display text-3xl">{percentage}%</p><p class="mt-2 text-xs leading-6 text-charcoal/60">{note}</p></li>"##,
                        label = escape(milestone.s("label")),
                        percentage = escape(&crate::cards::number_label(milestone.n("percentage"))),
                        note = escape(milestone.s("note")),
                    )
                })
                .collect::<String>()
        })
        .unwrap_or_default();

    let construction = detail.map_or_else(String::new, |detail| {
        let stages = detail
            .construction_stages()
            .iter()
            .map(|stage| {
                format!(
                    r##"<li class="flex items-center justify-between gap-3 border-b border-midnight/10 py-2 text-xs"><span class="text-charcoal/75">{label}</span><span class="font-sans text-[10px] uppercase tracking-[0.16em] text-stone">{status}</span></li>"##,
                    label = escape(stage.s("label")),
                    status = escape(stage.s("status")),
                )
            })
            .collect::<String>();
        format!(
            r##"<div class="mt-4"><div class="flex items-center justify-between font-sans text-[10px] uppercase tracking-[0.2em] text-stone"><span>Construction</span><span>{progress}%</span></div><div class="mt-2 h-1.5 w-full bg-midnight/10"><div class="h-full bg-champagne" style="width:{progress}%"></div></div><ul class="mt-4">{stages}</ul></div>"##,
            progress = detail.construction_progress(),
            stages = stages,
        )
    });

    let agent = detail.and_then(|detail| detail.agent()).map_or_else(String::new, |agent| {
        format!(
            r##"<div class="border border-midnight/12 bg-white p-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Demonstration consultant</p><p class="mt-2 font-display text-2xl">{name}</p><p class="text-xs text-charcoal/60">{role}</p><p class="mt-3 text-xs leading-6 text-charcoal/70">{phone}<br />{email}</p><p class="mt-3 text-[10px] uppercase tracking-[0.18em] text-stone">Fictional profile — not contactable</p></div>"##,
            name = escape(agent.s("name")),
            role = escape(agent.s("role")),
            phone = escape(agent.s("phone")),
            email = escape(agent.s("email")),
        )
    });

    let related = catalog
        .listings()
        .iter()
        .map(Listing::new)
        .filter(|candidate| {
            candidate.id() != listing.id()
                && candidate.location().locality() == listing.location().locality()
        })
        .take(3)
        .map(|candidate| property_card(ctx.overlay, candidate, "grid"))
        .collect::<Vec<_>>();
    let related_section = if related.is_empty() {
        String::new()
    } else {
        format!(
            r##"<section class="bg-ivory py-20">{}</section>"##,
            container(
                &format!(
                    r##"{heading}<div class="mt-10 grid gap-7 md:grid-cols-2 xl:grid-cols-3">{cards}</div>"##,
                    heading = section_heading(
                        Some("Nearby"),
                        "Other residences in this micro-market.",
                        None,
                        false
                    ),
                    cards = related.join(""),
                ),
                "",
            )
        )
    };

    let brochure = detail.map_or_else(String::new, |detail| {
        format!(
            r##"<div class="mt-6 flex flex-wrap gap-3">
  <a href="{brochure}" download class="inline-flex h-11 items-center border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Download brochure (PDF)</a>
  <a href="{plan}" target="_blank" rel="noreferrer" class="inline-flex h-11 items-center border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Master plan (SVG)</a>
</div>"##,
            brochure = escape(detail.brochure()),
            plan = escape(detail.master_plan()),
        )
    });

    let supports_3d = detail.is_some_and(|detail| detail.supports_3d());
    let three_d = if supports_3d {
        format!(
            r##"<div data-property-3d data-property-id="{id}" class="relative min-h-[320px] overflow-hidden border border-midnight/12 bg-charcoal">
  <img src="{src}" alt="Poster preview of {title}" class="absolute inset-0 h-full w-full object-cover opacity-70" loading="lazy" width="1200" height="800" />
  <div class="absolute inset-0 grid place-items-center"><button type="button" data-property-3d-start class="inline-flex h-11 items-center border border-champagne/60 bg-midnight/70 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-champagne">Load 3D preview (optional)</button></div>
</div>"##,
            id = escape(listing.id()),
            src = escape(primary.src()),
            title = escape(&title),
        )
    } else {
        format!(
            r##"<div class="border border-midnight/12 bg-white p-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">3D preview</p><p class="mt-2 text-sm leading-7 text-charcoal/70">This demonstration {category} does not include a procedural 3D model. The floor plan, gallery and specifications remain fully available.</p></div>"##,
            category = escape(&catalog.label("categoryLabels", listing.category())),
        )
    };

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">
  {header_container}
</section>
<section class="bg-ivory pb-20">
  {gallery_container}
  <div class="mx-auto mt-12 grid w-full max-w-[1440px] gap-12 px-6 sm:px-10 lg:grid-cols-12 lg:px-16">
    <div class="lg:col-span-7">
      <p class="font-sans text-[11px] uppercase tracking-[0.24em] text-stone">{category} · {locality}, Hyderabad</p>
      <h1 class="mt-4 font-display text-[clamp(2.6rem,5vw,4.5rem)] leading-[1.02] [text-wrap:balance]">{title}</h1>
      <div class="mt-5 flex flex-wrap items-center gap-3">
        <span class="bg-midnight px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-champagne">Demonstration listing</span>
        <span class="border border-midnight/15 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-midnight">{status}</span>
        <span class="font-sans text-[11px] uppercase tracking-[0.18em] text-charcoal/60">{bedrooms} · {bathrooms} · {area}</span>
      </div>
      <p class="mt-6 max-w-2xl text-base leading-8 text-charcoal/75">{summary}</p>
      <p class="mt-4 max-w-2xl text-sm leading-7 text-charcoal/60">{description}</p>
      <ul class="mt-6 grid gap-2 sm:grid-cols-2">{features}</ul>
      <ul class="mt-6 flex flex-wrap gap-2">{amenities}</ul>
      <div class="mt-8 grid gap-6 sm:grid-cols-2">
        <div>{three_d}</div>
        <div class="border border-midnight/12 bg-white p-6">
          <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Indicative price</p>
          <p class="mt-2 font-display text-4xl">{price}</p>
          <p class="mt-1 font-sans text-sm text-charcoal/60">{price_crore} · {possession}</p>
          <div class="mt-5 flex flex-wrap gap-2">
            <a href="/emi-calculator?property={id}" class="inline-flex h-10 items-center bg-midnight px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Calculate EMI</a>
            <a href="/schedule-visit?property={id}" class="inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Schedule a visit</a>
          </div>
          <button type="button" data-wishlist-toggle="{id}" aria-pressed="false" class="mt-3 inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Save to wishlist</button>
          <button type="button" data-compare-toggle="{id}" aria-pressed="false" class="mt-3 inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Add to compare</button>
          {brochure}
          <p class="mt-5 text-[10px] uppercase tracking-[0.18em] text-stone">Fictional pricing · not an offer</p>
        </div>
      </div>
      <div class="mt-10">
        <h2 class="font-display text-3xl">Specifications</h2>
        <dl class="mt-4">{specifications}</dl>
      </div>
      <div class="mt-10">
        <h2 class="font-display text-3xl">Construction</h2>
        {construction}
      </div>
      <div class="mt-10">
        <h2 class="font-display text-3xl">Payment plan</h2>
        <ul class="mt-4 grid gap-4 sm:grid-cols-2">{payment_plan}</ul>
      </div>
    </div>
    <aside class="lg:col-span-5">
      <div class="sticky top-28 space-y-6">
        {map}
        <div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">Nearby</h2><ul class="mt-3">{landmarks}</ul></div>
        {agent}
        <div class="border border-midnight/12 bg-white p-6">
          <h2 class="font-display text-2xl">Guest tools</h2>
          <ul class="mt-3 space-y-2 text-sm">
            <li><a class="text-midnight underline decoration-champagne underline-offset-4" href="/wishlist">Wishlist</a></li>
            <li><a class="text-midnight underline decoration-champagne underline-offset-4" href="/compare">Compare up to four</a></li>
            <li><a class="text-midnight underline decoration-champagne underline-offset-4" href="/emi-calculator?property={id}">EMI calculator</a></li>
            <li><a class="text-midnight underline decoration-champagne underline-offset-4" href="/floor-plans?plan={plan_id}">Dimensioned floor plan</a></li>
          </ul>
          <p class="mt-4 text-[10px] uppercase tracking-[0.18em] text-stone">Guest choices stay on this device</p>
        </div>
      </div>
    </aside>
  </div>
</section>
{related}
</main>"##,
        header_container = container(
            &format!(
                r##"{crumbs}
<p class="mt-6 font-sans text-[11px] uppercase tracking-[0.3em] text-champagne">{locality} · Hyderabad · Demonstration</p>"##,
                crumbs = breadcrumbs(&[
                    ("Home", "/"),
                    ("Properties", "/properties"),
                    (listing.location().locality(), ""),
                    (listing.id(), ""),
                ]),
                locality = escape(listing.location().locality()),
            ),
            "",
        ),
        gallery_container = container(
            &format!(
                r##"<div class="mt-8 grid gap-4 lg:grid-cols-12" data-gallery>
  <div class="relative aspect-[4/3] overflow-hidden bg-charcoal lg:col-span-9">{slides}
    <div class="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 p-4">
      <button type="button" data-gallery-prev class="inline-flex h-11 w-11 items-center justify-center border border-white/30 bg-midnight/60 text-ivory" aria-label="Previous image">←</button>
      <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/80" data-gallery-count>1 / {count}</p>
      <button type="button" data-gallery-next class="inline-flex h-11 w-11 items-center justify-center border border-white/30 bg-midnight/60 text-ivory" aria-label="Next image">→</button>
    </div>
  </div>
  <div class="grid grid-cols-3 gap-3 lg:col-span-3 lg:grid-cols-1">{thumbs}</div>
</div>
<p class="mt-3 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/50">Use arrow keys or the controls to browse · illustrative fictional imagery</p>"##,
                slides = slides,
                count = gallery.len(),
                thumbs = thumbs,
            ),
            "",
        ),
        map = map::property_map(listing.location().lat(), listing.location().lng(), &title),
        specifications = specifications,
        construction = construction,
        payment_plan = payment_plan,
        landmarks = landmarks,
        related = related_section,
        id = escape(listing.id()),
        title = escape(&title),
        category = escape(&catalog.label("categoryLabels", listing.category())),
        locality = escape(listing.location().locality()),
        status = escape(&status),
        bedrooms = escape(&format!("{} bedrooms", listing.bedrooms().unwrap_or(0))),
        bathrooms = escape(&format!("{} bathrooms", listing.bathrooms().unwrap_or(0))),
        area = escape(&format_area(listing.area())),
        summary = escape(listing.summary()),
        description = escape(listing.description()),
        features = features,
        amenities = amenities,
        price = escape(&format_inr(price)),
        price_crore = escape(&format_crore(price)),
        possession = escape(listing.possession_label()),
        plan_id = escape(catalog.floor_plan_for_listing(listing).s("id")),
        brochure = brochure,
        three_d = three_d,
        agent = agent,
    );

    Some(Page::new(&title, listing.summary(), body).with_canonical(&listing.path()))
}

/// JSON-LD payload for the detail page.
#[must_use]
pub fn structured_data(ctx: &Ctx<'_>, slug: &str) -> Option<Value> {
    let listing = catalog().listing_by_slug(slug)?;
    Some(Value::obj(vec![
        ("@context", Value::str("https://schema.org")),
        ("@type", Value::str("Apartment")),
        ("name", Value::str(listing_title(ctx.overlay, listing))),
        ("description", Value::str(listing.summary().to_string())),
        ("url", Value::str(listing.path())),
        (
            "address",
            Value::obj(vec![
                ("@type", Value::str("PostalAddress")),
                ("addressLocality", Value::str(listing.location().locality())),
                ("addressRegion", Value::str("Telangana")),
                ("addressCountry", Value::str("IN")),
            ]),
        ),
        ("numberOfRooms", Value::int(listing.bedrooms().unwrap_or(0))),
        ("floorSize", Value::num(listing.area())),
        (
            "offers",
            Value::obj(vec![
                ("@type", Value::str("Offer")),
                ("price", Value::num(listing_price(ctx.overlay, listing))),
                ("priceCurrency", Value::str("INR")),
                ("availability", Value::str("https://schema.org/InStock")),
            ]),
        ),
        ("isPartOfDemo", Value::Bool(true)),
        ("disclaimer", Value::str(catalog().site().s("demoNotice"))),
    ]))
}
