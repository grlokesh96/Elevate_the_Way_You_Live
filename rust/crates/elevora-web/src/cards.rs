//! Property, project and inventory cards shared by all pages.

use elevora_core::catalog::{Listing, catalog};
use elevora_core::inventory::{InventoryUnit, UnitStatus};
use elevora_core::money::{format_area, format_crore, format_inr};
use elevora_core::store::Overlay;

use crate::html::{classes, escape};

/// Listing title with admin overrides applied.
#[must_use]
pub fn listing_title(overlay: &Overlay, listing: Listing<'_>) -> String {
    overlay.listing_string(listing.id(), "title", listing.title())
}

/// Listing price with admin overrides applied.
#[must_use]
pub fn listing_price(overlay: &Overlay, listing: Listing<'_>) -> f64 {
    overlay.listing_number(listing.id(), "priceInr", listing.price())
}

/// Listing status label ("Available", "Under offer", "Sold").
#[must_use]
pub fn listing_status_label(overlay: &Overlay, listing: Listing<'_>) -> String {
    let status = overlay.listing_string(listing.id(), "status", listing.status());
    match status.as_str() {
        "under-offer" => "Under offer".to_string(),
        "sold" => "Sold".to_string(),
        _ => catalog().label("projectStatus", listing.construction_status()),
    }
}

/// Property card used by the homepage, catalogue, wishlist and compare pages.
#[must_use]
pub fn property_card(overlay: &Overlay, listing: Listing<'_>, variant: &str) -> String {
    let title = listing_title(overlay, listing);
    let price = listing_price(overlay, listing);
    let status = listing_status_label(overlay, listing);
    let gallery = listing.gallery();
    let image = gallery.first().copied().unwrap_or_else(|| listing.image());
    let is_list = variant == "list";
    let specs = format!(
        "{} · {} · {}",
        listing.bedrooms().map_or_else(
            || "Land / Office".to_string(),
            |bedrooms| format!("{bedrooms} BHK")
        ),
        format_area(listing.area()),
        listing.location().locality()
    );
    let features = listing
        .features()
        .iter()
        .take(3)
        .map(|feature| {
            format!(
                r##"<li class="flex items-start gap-2 text-xs leading-6 text-charcoal/70"><span aria-hidden="true" class="mt-2 block h-1 w-1 shrink-0 bg-champagne"></span>{}</li>"##,
                escape(feature)
            )
        })
        .collect::<String>();
    let status_badge = if listing.status() == "available" {
        String::new()
    } else {
        format!(
            r##"<span class="bg-ivory/90 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-midnight">{}</span>"##,
            escape(&status)
        )
    };

    format!(
        r##"<article class="{article_classes}" data-listing-id="{id}" data-property-card>
  <div class="{media_classes}">
    <img src="{src}" alt="{alt}" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.035]" width="800" height="600" />
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight/55 via-transparent to-midnight/20"></div>
    <div class="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
      <div class="flex flex-wrap gap-2">
        <span class="bg-midnight/85 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-champagne backdrop-blur-sm">Demo listing</span>
        {status_badge}
      </div>
      <button type="button" data-wishlist-toggle="{id}" aria-pressed="false" aria-label="Save {title_attr} to wishlist" class="inline-flex h-11 w-11 items-center justify-center border border-white/25 bg-midnight/60 text-ivory backdrop-blur-md transition-colors hover:border-champagne hover:text-champagne focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="h-4 w-4"><path d="M12 20s-7-4.35-7-9a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 4.65-7 9-7 9Z"/></svg>
        <span class="sr-only">Wishlist</span>
      </button>
    </div>
    <div class="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
      <p class="font-display text-2xl text-ivory">{price_crore}</p>
      <span class="font-sans text-[9px] uppercase tracking-[0.22em] text-ivory/70">{status}</span>
    </div>
  </div>
  <div class="flex flex-1 flex-col p-6">
    <p class="font-sans text-[10px] uppercase tracking-[0.24em] text-stone">{category}</p>
    <h3 class="mt-3 font-display text-3xl leading-tight text-midnight"><a href="{href}" class="transition-colors hover:text-charcoal">{title}</a></h3>
    <p class="mt-3 text-sm leading-7 text-charcoal/70">{summary}</p>
    <p class="mt-4 font-sans text-[11px] uppercase tracking-[0.18em] text-charcoal/60">{specs}</p>
    <ul class="mt-4 space-y-1.5">{features}</ul>
    <p class="mt-5 font-sans text-sm font-medium text-midnight">{price}</p>
    <div class="mt-6 flex flex-wrap items-center gap-2 border-t border-midnight/10 pt-5">
      <a href="{href}" class="inline-flex h-10 items-center bg-midnight px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-charcoal">View details</a>
      <button type="button" data-compare-toggle="{id}" aria-pressed="false" class="inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight transition-colors hover:border-midnight">Compare</button>
      <a href="/emi-calculator?property={id}" class="inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight transition-colors hover:border-midnight">EMI</a>
    </div>
  </div>
</article>"##,
        article_classes = classes(&[
            "group flex h-full border border-midnight/12 bg-white",
            if is_list {
                "flex-col sm:flex-row"
            } else {
                "flex-col"
            }
        ]),
        media_classes = classes(&[
            "relative overflow-hidden bg-charcoal",
            if is_list {
                "aspect-[4/3] shrink-0 sm:aspect-auto sm:w-[42%]"
            } else {
                "aspect-[4/3]"
            }
        ]),
        src = escape(image.src()),
        alt = escape(image.alt()),
        title_attr = escape(&title),
        price_crore = escape(&format_crore(price)),
        status = escape(&status),
        category = escape(
            &catalog()
                .label("amenities", listing.category())
                .replace('_', " ")
        )
        .replace("luxury-apartment", "Luxury Apartments"),
        href = escape(&listing.path()),
        title = escape(&title),
        summary = escape(listing.summary()),
        specs = escape(&specs),
        features = features,
        price = escape(&format_inr(price)),
        id = escape(listing.id()),
    )
}

/// Project card.
#[must_use]
pub fn project_card(overlay: &Overlay, project: elevora_core::catalog::Project<'_>) -> String {
    let name = overlay.project_string(project.id(), "name", project.name());
    let status = overlay.project_string(project.id(), "status", project.status());
    format!(
        r##"<article class="group flex h-full flex-col border border-midnight/12 bg-white" data-project-id="{id}">
  <div class="relative aspect-[16/10] overflow-hidden bg-charcoal">
    <img src="{src}" alt="{alt}" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.035]" width="800" height="500" />
    <span class="absolute left-4 top-4 bg-midnight/85 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-champagne">{status}</span>
  </div>
  <div class="flex flex-1 flex-col p-6">
    <p class="font-sans text-[10px] uppercase tracking-[0.24em] text-stone">{locality}</p>
    <h3 class="mt-3 font-display text-3xl leading-tight"><a href="{href}" class="transition-colors hover:text-charcoal">{name}</a></h3>
    <p class="mt-3 flex-1 text-sm leading-7 text-charcoal/70">{summary}</p>
    <a href="{href}" class="mt-6 inline-flex w-fit border-b border-champagne pb-1 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-midnight">View project</a>
  </div>
</article>"##,
        id = escape(project.id()),
        src = escape(project.image().src()),
        alt = escape(project.image().alt()),
        status = escape(&catalog().label("projectStatus", &status)),
        locality = escape(project.location().locality()),
        name = escape(&name),
        summary = escape(project.summary()),
        href = escape(&project.path()),
    )
}

/// `12` / `1.5` — compact number without a trailing `.0`.
#[must_use]
pub fn number_label(value: f64) -> String {
    if (value - value.trunc()).abs() < f64::EPSILON {
        format!("{}", value.trunc() as i64)
    } else {
        format!("{value}")
    }
}

/// Availability pill for an inventory unit.
#[must_use]
pub fn availability_badge(status: &UnitStatus) -> String {
    format!(
        r##"<span class="inline-flex items-center gap-2 border px-2.5 py-1 font-sans text-[9px] font-semibold uppercase tracking-[0.18em]" style="border-color:{color}66;color:{color}"><span aria-hidden="true" class="block h-1.5 w-1.5 rounded-full" style="background:{color}"></span>{label}</span>"##,
        color = status.color(),
        label = escape(status.label())
    )
}

/// Compact inventory row used by the accessible 3D explorer list.
#[must_use]
pub fn inventory_row(unit: &InventoryUnit, selected: bool) -> String {
    format!(
        r##"<li><button type="button" data-unit-select="{id}" aria-pressed="{pressed}" class="{classes}">
  <span class="font-sans text-xs font-medium tracking-[0.08em]">{id}</span>
  <span class="font-sans text-[10px] uppercase tracking-[0.16em] text-current/70">{config}</span>
  <span class="ml-auto font-sans text-[11px]">{price}</span>
</button></li>"##,
        id = escape(&unit.id),
        pressed = selected,
        classes = classes(&[
            "flex w-full items-center gap-3 border-l-2 px-3 py-2 text-left transition-colors",
            if selected {
                "border-champagne bg-champagne/10 text-champagne"
            } else {
                "border-transparent text-ivory/70 hover:bg-white/5 hover:text-ivory"
            }
        ]),
        config = escape(unit.configuration),
        price = escape(&format_inr(unit.price_inr as f64)),
    )
}
