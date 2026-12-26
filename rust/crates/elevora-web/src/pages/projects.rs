//! Project index and project detail pages.

use elevora_core::catalog::{self, Listing, Project, catalog};
use elevora_core::money::format_inr;

use crate::cards::{listing_price, project_card, property_card};
use crate::context::{Ctx, Page};
use crate::html::escape;
use crate::ui::{breadcrumbs, container, eyebrow, section_heading};

/// `/projects`
#[must_use]
pub fn index(ctx: &Ctx<'_>) -> Page {
    let catalog = catalog();
    let filter = ctx.query.value("q", "").to_lowercase();
    let category = ctx.query.value("category", "all");
    let projects = catalog
        .projects()
        .iter()
        .map(Project::new)
        .filter(|project| {
            let name = ctx.project_string(project.id(), "name", project.name());
            let haystack = format!(
                "{name} {} {}",
                project.location().locality(),
                project.summary()
            )
            .to_lowercase();
            (filter.is_empty() || haystack.contains(&filter))
                && (category == "all" || project.category() == category)
        })
        .map(|project| project_card(ctx.overlay, project))
        .collect::<Vec<_>>()
        .join("");

    let mut categories = String::new();
    for value in catalog.categories() {
        let id = value.as_str().unwrap_or("");
        categories.push_str(&format!(
            r##"<option value="{id}"{selected}>{label}</option>"##,
            id = escape(id),
            selected = if category == id { " selected" } else { "" },
            label = escape(&catalog.label("categoryLabels", id)),
        ));
    }

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-16 pt-36 text-ivory sm:pt-44">
  {hero}
</section>
<section class="bg-ivory py-16 sm:py-24">
  {grid}
</section>
</main>"##,
        hero = container(
            &format!(
                r##"{eyebrow}
<h1 class="mt-6 font-display text-[clamp(3rem,7vw,6rem)] leading-[0.96]">Projects of quiet ambition.</h1>
<p class="mt-6 max-w-2xl text-base leading-8 text-ivory/65">Each Elevora project has its own story, location and related listings. Sky Gardens additionally carries the full 240-home inventory and 3D explorer.</p>"##,
                eyebrow = eyebrow("Elevora · Projects", "text-champagne"),
            ),
            "",
        ),
        grid = container(
            &format!(
                r##"<div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
  {heading}
  <form method="get" action="/projects" class="flex flex-wrap items-end gap-3">
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Search<input type="search" name="q" value="{query}" class="h-11 border border-midnight/15 bg-white px-4 font-sans text-sm normal-case tracking-normal" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Category<select name="category" class="h-11 border border-midnight/15 bg-white px-4 font-sans text-sm normal-case tracking-normal"><option value="all">All categories</option>{categories}</select></label>
    <button type="submit" class="inline-flex h-11 items-center bg-midnight px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Filter</button>
  </form>
</div>
<div class="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{projects}</div>"##,
                heading = section_heading(
                    Some("Project index"),
                    "Developments with a clear point of view.",
                    Some("All sixteen projects are fictional demonstration records."),
                    false
                ),
                query = escape(&ctx.query.value("q", "")),
                categories = categories,
                projects = projects,
            ),
            "",
        ),
    );

    Page::new(
        "Projects",
        "Sixteen fictional Elevora developments across Hyderabad, including the 240-home Sky Gardens masterplan.",
        body,
    )
    .with_canonical("/projects")
}

/// `/projects/[slug]`
#[must_use]
pub fn detail(ctx: &Ctx<'_>, slug: &str) -> Option<Page> {
    let catalog = catalog();
    let project = catalog.project_by_slug(slug)?;
    let name = ctx.project_string(project.id(), "name", project.name());
    let status = ctx.project_string(project.id(), "status", project.status());
    let is_sky_gardens = project.slug() == "elevora-sky-gardens";

    let listings = project
        .listing_ids()
        .iter()
        .filter_map(|id| catalog.listing_by_id(id))
        .map(|listing| property_card(ctx.overlay, listing, "grid"))
        .collect::<Vec<_>>();
    let listing_section = if listings.is_empty() {
        r##"<div class="mt-8 border border-midnight/12 bg-white p-6"><p class="text-sm leading-7 text-charcoal/70">This demonstration project has no individual listings yet. Its story, location and amenities remain fully browsable, and the <a class="underline decoration-champagne underline-offset-4" href="/properties">15-listing catalogue</a> shows comparable residences.</p></div>"##.to_string()
    } else {
        format!(
            r##"<div class="mt-8 grid gap-7 md:grid-cols-2 xl:grid-cols-3">{}</div>"##,
            listings.join("")
        )
    };

    let inventory_section = if is_sky_gardens {
        r##"<div class="mt-12 border border-champagne/40 bg-champagne/10 p-6">
  <p class="font-sans text-[10px] uppercase tracking-[0.22em] text-midnight">Full inventory</p>
  <h2 class="mt-2 font-display text-3xl">240 generated Sky Gardens residences</h2>
  <p class="mt-3 max-w-2xl text-sm leading-7 text-charcoal/75">Three towers, twenty floors and four homes per floor. Availability, prices and floor plans are deterministic and mirrored in the 3D explorer, the accessible list and the URL.</p>
  <div class="mt-5 flex flex-wrap gap-3">
    <a href="/explore-3d?tower=A&amp;floor=12&amp;unit=A-12-03" class="inline-flex h-11 items-center bg-midnight px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Open 3D explorer</a>
    <a href="/floor-plans?plan=3bhk-signature" class="inline-flex h-11 items-center border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Dimensioned floor plans</a>
  </div>
</div>"##.to_string()
    } else {
        String::new()
    };

    let price_range = project
        .listing_ids()
        .iter()
        .filter_map(|id| catalog.listing_by_id(id))
        .map(|listing| listing_price(ctx.overlay, listing))
        .fold(None::<(f64, f64)>, |range, price| match range {
            None => Some((price, price)),
            Some((min, max)) => Some((min.min(price), max.max(price))),
        });
    let price_label = price_range.map_or_else(
        || "Demonstration project".to_string(),
        |(min, max)| {
            if (min - max).abs() < f64::EPSILON {
                format_inr(min)
            } else {
                format!("{} – {}", format_inr(min), format_inr(max))
            }
        },
    );

    let body = format!(
        r##"<main id="main-content">
<section class="relative bg-midnight pb-16 pt-32 text-ivory sm:pt-40">
  <div class="mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-16">
    {crumbs}
    <div class="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
      <div class="lg:col-span-7">
        <p class="font-sans text-[11px] uppercase tracking-[0.3em] text-champagne">{status_label} · {locality} · Demonstration project</p>
        <h1 class="mt-5 font-display text-[clamp(3rem,7vw,6rem)] leading-[0.96] [text-wrap:balance]">{name}</h1>
        <p class="mt-6 max-w-2xl text-base leading-8 text-ivory/65">{summary}</p>
        <p class="mt-4 font-sans text-sm uppercase tracking-[0.18em] text-champagne">{price_label}</p>
      </div>
      <div class="lg:col-span-5"><img src="{src}" alt="{alt}" class="w-full" width="1200" height="800" fetchpriority="high" /></div>
    </div>
  </div>
</section>
<section class="bg-ivory py-16 sm:py-24">
  {body_container}
</section>
</main>"##,
        crumbs = breadcrumbs(&[("Home", "/"), ("Projects", "/projects"), (&name, "")]),
        status_label = escape(&catalog.label("projectStatus", &status)),
        locality = escape(project.location().locality()),
        name = escape(&name),
        summary = escape(project.summary()),
        price_label = escape(&price_label),
        src = escape(project.image().src()),
        alt = escape(project.image().alt()),
        body_container = container(
            &format!(
                r##"<div class="grid gap-10 lg:grid-cols-12">
  <div class="lg:col-span-7">
    <h2 class="font-display text-3xl">Residences in this project</h2>
    {listing_section}
    {inventory_section}
  </div>
  <aside class="lg:col-span-5">
    <div class="border border-midnight/12 bg-white p-6">
      <h2 class="font-display text-2xl">Project facts</h2>
      <dl class="mt-4 space-y-3 text-sm">
        <div class="flex items-baseline justify-between gap-4 border-b border-midnight/10 py-2"><dt class="text-charcoal/60">Category</dt><dd>{category}</dd></div>
        <div class="flex items-baseline justify-between gap-4 border-b border-midnight/10 py-2"><dt class="text-charcoal/60">Status</dt><dd>{status_label}</dd></div>
        <div class="flex items-baseline justify-between gap-4 border-b border-midnight/10 py-2"><dt class="text-charcoal/60">Location</dt><dd>{locality}, Hyderabad</dd></div>
        <div class="flex items-baseline justify-between gap-4 border-b border-midnight/10 py-2"><dt class="text-charcoal/60">Listings</dt><dd>{count}</dd></div>
        <div class="flex items-baseline justify-between gap-4 py-2"><dt class="text-charcoal/60">Indicative prices</dt><dd>{price_label}</dd></div>
      </dl>
      <div class="mt-6 flex flex-wrap gap-2">
        <a href="/properties" class="inline-flex h-10 items-center bg-midnight px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">All properties</a>
        <a href="/schedule-visit" class="inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Schedule a visit</a>
      </div>
      <p class="mt-5 text-[10px] uppercase tracking-[0.18em] text-stone">Fictional project record</p>
    </div>
  </aside>
</div>"##,
                listing_section = listing_section,
                inventory_section = inventory_section,
                category = escape(&catalog.label("categoryLabels", project.category())),
                status_label = escape(&catalog.label("projectStatus", &status)),
                locality = escape(project.location().locality()),
                count = project.listing_ids().len(),
                price_label = escape(&price_label),
            ),
            "",
        ),
    );

    Some(Page::new(&name, project.summary(), body).with_canonical(&project.path()))
}

/// Projects referenced by the sitemap.
#[must_use]
pub fn slugs() -> Vec<String> {
    catalog::catalog()
        .projects()
        .iter()
        .map(|project| project.s("slug").to_string())
        .collect()
}

/// Listings referenced by the sitemap.
#[must_use]
pub fn listing_slugs() -> Vec<String> {
    catalog::catalog()
        .listings()
        .iter()
        .map(Listing::new)
        .map(|listing| listing.slug().to_string())
        .collect()
}
