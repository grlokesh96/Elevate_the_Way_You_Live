//! Homepage: hero, in-page search, featured residences, 3D project, amenities,
//! location, developments, editorial sections, gallery, testimonials, FAQ and
//! contact.

use elevora_core::catalog::{Listing, catalog};
use elevora_core::json::Value;
use elevora_core::money::{format_area, format_inr};

use crate::cards::{listing_price, listing_title, project_card, property_card};
use crate::context::{Ctx, Page};
use crate::html::escape;
use crate::ui::{container, eyebrow, section_heading};

/// Renders the homepage.
#[must_use]
pub fn render(ctx: &Ctx<'_>) -> Page {
    let catalog = catalog();
    let site = catalog.site();
    let featured: Vec<Listing<'_>> = catalog
        .listings()
        .iter()
        .map(Listing::new)
        .filter(|listing| {
            ctx.overlay
                .listing_flag(listing.id(), "featured", listing.featured())
        })
        .collect();
    let featured_cards = featured
        .iter()
        .take(6)
        .map(|listing| property_card(ctx.overlay, *listing, "grid"))
        .collect::<Vec<_>>()
        .join("");

    let mut location_items = String::new();
    for place in catalog.location_advantages() {
        location_items.push_str(&format!(
            r##"<li class="flex items-baseline justify-between gap-4 border-b border-midnight/10 py-3"><span class="text-sm text-charcoal/80">{name}<span class="ml-2 font-sans text-[9px] uppercase tracking-[0.18em] text-stone">{category}</span></span><span class="font-sans text-[11px] text-midnight">{time}</span></li>"##,
            name = escape(place.s("name")),
            category = escape(place.s("category")),
            time = escape(place.s("travelTime")),
        ));
    }

    let mut amenity_cards = String::new();
    for (index, amenity) in catalog.amenity_showcase().iter().enumerate() {
        let title = ctx
            .content(&format!("amenity.{}.title", amenity.s("id")))
            .unwrap_or_else(|| amenity.s("title").to_string());
        let card = format!(
            r##"<article class="group relative overflow-hidden bg-charcoal {span}">
  <img src="{src}" alt="{alt}" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-[1400ms] group-hover:scale-[1.04]" width="800" height="600" />
  <div aria-hidden="true" class="absolute inset-0 bg-gradient-to-t from-midnight/80 via-midnight/20 to-transparent"></div>
  <div class="relative flex h-full min-h-[240px] flex-col justify-end p-6">
    <p class="font-sans text-[9px] uppercase tracking-[0.24em] text-champagne">{index:02}</p>
    <h3 class="mt-2 font-display text-2xl text-ivory">{title}</h3>
    <p class="mt-2 max-w-sm text-xs leading-6 text-ivory/70">{description}</p>
  </div>
</article>"##,
            span = match index {
                0 => "sm:col-span-2 lg:row-span-2 min-h-[380px]",
                3 => "lg:row-span-2",
                _ => "min-h-[240px]",
            },
            src = escape(amenity.s("image")),
            alt = escape(amenity.s("alt")),
            index = index + 1,
            title = escape(&title),
            description = escape(amenity.s("description")),
        );
        amenity_cards.push_str(&card);
    }

    let mut project_cards = String::new();
    for project in catalog.projects().iter().take(6) {
        project_cards.push_str(&project_card(
            ctx.overlay,
            elevora_core::catalog::Project::new(project),
        ));
    }

    let mut testimonials = String::new();
    for testimonial in catalog.testimonials() {
        let quote = ctx
            .content(&format!("testimonial.{}.quote", testimonial.s("id")))
            .unwrap_or_else(|| testimonial.s("quote").to_string());
        testimonials.push_str(&format!(
            r##"<figure class="border border-midnight/12 bg-white p-8"><blockquote class="font-display text-2xl leading-snug text-midnight">“{quote}”</blockquote><figcaption class="mt-6 border-t border-midnight/10 pt-4"><span class="block font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-midnight">{name}</span><span class="mt-1 block text-xs text-charcoal/60">{context}</span></figcaption></figure>"##,
            quote = escape(&quote),
            name = escape(testimonial.s("name")),
            context = escape(testimonial.s("context")),
        ));
    }

    let mut faq = String::new();
    for item in catalog.faq() {
        faq.push_str(&format!(
            r##"<details class="group border-b border-midnight/12 py-5"><summary class="flex cursor-pointer items-center justify-between gap-4 font-display text-2xl text-midnight marker:hidden">{question}<span aria-hidden="true" class="font-sans text-lg text-champagne transition-transform group-open:rotate-45">+</span></summary><p class="mt-4 max-w-3xl text-sm leading-7 text-charcoal/70">{answer}</p></details>"##,
            question = escape(item.s("question")),
            answer = escape(item.s("answer")),
        ));
    }

    let mut category_options = String::new();
    for category in catalog.categories() {
        let id = category.as_str().unwrap_or("");
        category_options.push_str(&format!(
            r##"<option value="{id}">{label}</option>"##,
            id = escape(id),
            label = escape(&catalog.label("categoryLabels", id)),
        ));
    }
    let mut location_options = String::new();
    for locality in catalog.localities() {
        location_options.push_str(&format!(
            r##"<option value="{value}">{value}</option>"##,
            value = escape(&locality)
        ));
    }

    let search_action = "/properties";
    let body = format!(
        r##"<main id="main-content">
<section aria-label="Elevora cinematic introduction" class="relative flex min-h-[100svh] items-end overflow-hidden bg-midnight pb-24 pt-40 text-ivory">
  <img src="/images/hero-elevora.jpg" alt="Fictional luxury residential tower in Hyderabad at blue hour" class="absolute inset-0 h-full w-full object-cover opacity-70" width="1672" height="941" fetchpriority="high" />
  <div aria-hidden="true" class="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/50 to-midnight/20"></div>
  {container_hero}
  <a href="#properties" class="absolute bottom-7 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-3 text-ivory/60 transition-colors hover:text-champagne sm:flex" aria-label="Scroll to property search"><span class="font-sans text-[9px] uppercase tracking-[0.34em]">Scroll</span><span class="relative block h-12 w-px overflow-hidden bg-white/20"><span class="elevora-scroll-dot absolute left-0 top-0 h-4 w-px bg-champagne"></span></span></a>
</section>

<section id="properties" class="scroll-mt-20 bg-ivory py-20 sm:py-28">
  {container_search}
</section>

<section id="residences" class="scroll-mt-20 bg-[#f1ece3] py-24 sm:py-32">
  {container_featured}
</section>

<section id="project-3d" class="scroll-mt-20 bg-midnight py-24 text-ivory sm:py-32">
  {container_project}
</section>

<section id="amenities" class="scroll-mt-20 bg-midnight pb-24 text-ivory sm:pb-32">
  {container_amenities}
</section>

<section id="location" class="scroll-mt-20 bg-white py-24 sm:py-32">
  {container_location}
</section>

<section id="developments" class="scroll-mt-20 bg-ivory py-24 sm:py-32">
  {container_developments}
</section>

<section id="about" class="scroll-mt-20 bg-white py-24 sm:py-32">
  {container_about}
</section>

<section id="gallery" class="scroll-mt-20 bg-[#f1ece3] py-24 sm:py-32">
  {container_gallery}
</section>

<section id="testimonials" class="scroll-mt-20 bg-white py-24 sm:py-32">
  {container_testimonials}
</section>

<section id="faq" class="scroll-mt-20 bg-ivory py-24 sm:py-32">
  {container_faq}
</section>

<section id="contact" class="scroll-mt-20 bg-midnight py-24 text-ivory sm:py-32">
  {container_contact}
</section>
</main>"##,
        container_hero = container(
            &format!(
                r##"<div class="max-w-5xl">
  <p class="animate-elevora-rise font-sans text-[11px] font-semibold uppercase tracking-[0.36em] text-champagne">Hyderabad · India · Demonstration collection</p>
  <h1 class="animate-elevora-rise-delayed mt-7 font-display text-[clamp(3.6rem,9vw,8.5rem)] leading-[0.92] tracking-[-0.015em] [text-wrap:balance]">{tagline}</h1>
  <p id="elevora-hero-subtitle" class="animate-elevora-rise-late mt-8 max-w-xl text-base leading-8 text-ivory/75 sm:text-lg">Discover thoughtfully designed homes that redefine modern luxury.</p>
  <div class="animate-elevora-rise-late mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
    <a href="/properties" class="inline-flex h-14 items-center justify-center gap-2 bg-champagne px-9 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight transition-colors hover:bg-[#dec391]">Explore Properties</a>
    <a href="#project-3d" class="inline-flex h-14 items-center justify-center gap-2 border border-white/30 px-9 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-champagne hover:text-champagne">Experience in 3D</a>
  </div>
</div>"##,
                tagline = escape(site.s("tagline"))
            ),
            "relative z-10",
        ),
        container_search = container(
            &format!(
                r##"<div class="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
  {heading}
  <a href="/explore-3d" class="inline-flex w-fit border-b border-champagne pb-2 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-midnight">Explore Sky Gardens in 3D</a>
</div>
<form action="{action}" method="get" class="mt-10 border border-midnight/12 bg-white p-6 sm:p-8" role="search" aria-label="Property search">
  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Search<input type="search" name="q" placeholder="Locality, project or keyword" class="h-12 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal text-midnight" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Location<select name="location" class="h-12 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal text-midnight"><option value="all">All locations</option>{location_options}</select></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Property type<select name="type" class="h-12 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal text-midnight"><option value="all">All types</option>{category_options}</select></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Bedrooms<select name="beds" class="h-12 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal text-midnight"><option value="any">Any</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option><option value="5">5+</option></select></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Min budget (INR)<input type="number" name="min" min="0" step="100000" placeholder="20000000" class="h-12 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal text-midnight" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Max budget (INR)<input type="number" name="max" min="0" step="100000" placeholder="100000000" class="h-12 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal text-midnight" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Possession<select name="possession" class="h-12 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal text-midnight"><option value="any">Any possession</option><option value="ready">Ready to move</option><option value="2026">By 2026</option><option value="2027">By 2027</option><option value="2028">By 2028</option></select></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-charcoal/60">Amenities<select name="amenities" class="h-12 border border-midnight/15 bg-ivory px-4 font-sans text-sm normal-case tracking-normal text-midnight"><option value="">Any amenity</option><option value="swimming-pool">Swimming pool</option><option value="clubhouse">Clubhouse</option><option value="gymnasium">Gymnasium</option><option value="parking">Parking</option><option value="security">Security</option></select></label>
  </div>
  <div class="mt-6 flex flex-wrap items-center gap-3">
    <button type="submit" class="inline-flex h-12 items-center bg-champagne px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight transition-colors hover:bg-[#dec391]">Search 15 properties</button>
    <a href="/properties" class="inline-flex h-12 items-center border border-midnight/20 px-6 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight">View all</a>
    <p class="font-sans text-[10px] uppercase tracking-[0.18em] text-stone">Every property is fictional · 15 listings</p>
  </div>
</form>"##,
                heading = section_heading(
                    Some("Property search"),
                    "Find your Elevora address.",
                    Some(
                        "Fifteen fictional homes, plots and workplaces across Hyderabad. Filter by budget, configuration, possession and amenities."
                    ),
                    false
                ),
                action = search_action,
                location_options = location_options,
                category_options = category_options,
            ),
            "",
        ),
        container_featured = container(
            &format!(
                r##"<div class="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">{heading}<a href="/properties" class="inline-flex h-12 w-fit items-center bg-midnight px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory">Search all 15 properties</a></div>
<div class="mt-14 grid gap-7 md:grid-cols-2 xl:grid-cols-3">{cards}</div>"##,
                heading = section_heading(
                    Some("Featured properties"),
                    "Residences of quiet distinction.",
                    Some(
                        "A curated selection from the fictional Elevora listings with galleries, local wishlists, comparison and procedural 3D previews."
                    ),
                    false
                ),
                cards = featured_cards,
            ),
            "",
        ),
        container_project = container(
            &format!(
                r##"<div class="grid gap-12 lg:grid-cols-12 lg:items-center">
  <div class="lg:col-span-5">
    {eyebrow}
    <h2 class="mt-6 font-display text-4xl leading-[1.02] sm:text-5xl lg:text-6xl">Elevora Sky Gardens.</h2>
    <p class="mt-6 max-w-xl text-base leading-8 text-ivory/65">A fictional 20-storey, three-tower masterplan in Kokapet with four residences per floor — 240 deterministic homes generated from the same inventory model as the 3D explorer.</p>
    <dl class="mt-8 grid grid-cols-2 gap-4 font-sans text-xs uppercase tracking-[0.16em] text-ivory/60">
      <div class="border border-white/12 p-4"><dt>Towers</dt><dd class="mt-2 font-display text-2xl normal-case tracking-normal text-ivory">A · B · C</dd></div>
      <div class="border border-white/12 p-4"><dt>Residences</dt><dd class="mt-2 font-display text-2xl normal-case tracking-normal text-ivory">240</dd></div>
      <div class="border border-white/12 p-4"><dt>Floors</dt><dd class="mt-2 font-display text-2xl normal-case tracking-normal text-ivory">20 each</dd></div>
      <div class="border border-white/12 p-4"><dt>Acceptance unit</dt><dd class="mt-2 font-display text-2xl normal-case tracking-normal text-ivory">A-12-03</dd></div>
    </dl>
    <div class="mt-8 flex flex-wrap gap-3">
      <a href="/explore-3d?tower=A&amp;floor=12&amp;unit=A-12-03" class="inline-flex h-12 items-center bg-champagne px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight">Open the 3D explorer</a>
      <a href="/projects/elevora-sky-gardens" class="inline-flex h-12 items-center border border-white/30 px-6 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory">Project details</a>
    </div>
    <p class="mt-6 text-[10px] uppercase tracking-[0.2em] text-stone">Poster-first rendering · WebGL optional · reduced motion aware</p>
  </div>
  <div class="lg:col-span-7">
    <div data-explorer-widget data-explorer-mode="showcase" data-explorer-tower="A" data-explorer-floor="12" class="relative min-h-[420px] overflow-hidden border border-white/12 bg-charcoal">
      <img src="/images/hero-elevora.jpg" alt="Fictional Elevora Sky Gardens masterplan at blue hour" class="absolute inset-0 h-full w-full object-cover opacity-70" loading="lazy" width="1200" height="800" />
      <div class="absolute inset-0 grid place-items-center">
        <button type="button" data-explorer-start class="inline-flex h-12 items-center border border-champagne/60 bg-midnight/70 px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">Load interactive 3D (optional)</button>
      </div>
      <p class="absolute bottom-4 left-4 right-4 text-[10px] uppercase tracking-[0.2em] text-ivory/60">Poster preview · three towers · 240 residences · no WebGL required for the list</p>
    </div>
  </div>
</div>"##,
                eyebrow = eyebrow("Featured project · 3D masterplan", "text-champagne"),
            ),
            "",
        ),
        container_amenities = container(
            &format!(
                r##"<div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">{heading}<a href="/projects/elevora-sky-gardens" class="inline-flex w-fit border-b border-champagne pb-2 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">See the full amenity schedule</a></div>
<div class="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards}</div>"##,
                heading = section_heading(
                    Some("Amenities"),
                    "Everyday rituals, considered.",
                    Some("Illustrative amenity spaces from the fictional Elevora developments."),
                    true
                ),
                cards = amenity_cards,
            ),
            "",
        ),
        container_location = container(
            &format!(
                r##"<div class="grid gap-12 lg:grid-cols-12">
  <div class="lg:col-span-5">{heading}
    <p class="mt-6 text-sm leading-7 text-charcoal/70">Sample travel times and fictional places. The schematic map is always available; MapLibre tiles are optional and fail silently.</p>
    <a href="/contact" class="mt-8 inline-flex h-12 items-center bg-midnight px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory">Plan a visit</a>
  </div>
  <div class="lg:col-span-7">
    <div data-map data-map-fallback="schematic" class="border border-midnight/12 bg-white p-4">
      {map}
    </div>
    <ul class="mt-6 grid gap-x-10 sm:grid-cols-2">{location_items}</ul>
  </div>
</div>"##,
                heading = section_heading(
                    Some("Location advantages"),
                    "Kokapet, Gachibowli and beyond.",
                    None,
                    false
                ),
                map = crate::map::schematic(catalog.location_advantages()),
                location_items = location_items,
            ),
            "",
        ),
        container_developments = container(
            &format!(
                r##"<div class="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">{heading}<a href="/projects" class="inline-flex h-12 w-fit items-center border border-midnight/20 px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight">All 16 projects</a></div>
<div class="mt-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{cards}</div>"##,
                heading = section_heading(
                    Some("Developments"),
                    "Project index.",
                    Some(
                        "Sixteen fictional developments across Hyderabad, each with its own story and related listings."
                    ),
                    false
                ),
                cards = project_cards,
            ),
            "",
        ),
        container_about = container(
            &format!(
                r##"<div class="grid gap-12 lg:grid-cols-12 lg:items-center">
  <div class="lg:col-span-6">{heading}
    <p class="mt-6 text-base leading-8 text-charcoal/70">Elevora is a demonstration brand: an architecture-led study of light, material and quiet luxury. Every image, price, dimension and testimonial is fictional, produced to exercise a production-grade real estate experience end to end.</p>
    <dl class="mt-8 grid grid-cols-2 gap-6">
      <div><dt class="font-sans text-[10px] uppercase tracking-[0.22em] text-stone">Residences</dt><dd class="mt-2 font-display text-4xl">15</dd></div>
      <div><dt class="font-sans text-[10px] uppercase tracking-[0.22em] text-stone">Projects</dt><dd class="mt-2 font-display text-4xl">16</dd></div>
      <div><dt class="font-sans text-[10px] uppercase tracking-[0.22em] text-stone">Sky Gardens homes</dt><dd class="mt-2 font-display text-4xl">240</dd></div>
      <div><dt class="font-sans text-[10px] uppercase tracking-[0.22em] text-stone">Floor plans</dt><dd class="mt-2 font-display text-4xl">6</dd></div>
    </dl>
  </div>
  <div class="lg:col-span-6"><img src="/images/about-elevora.jpg" alt="Original architectural study of warm ivory stone and bronze screens" class="w-full" width="1200" height="900" loading="lazy" /></div>
</div>"##,
                heading =
                    section_heading(Some("The studio"), "A quiet idea of luxury.", None, false),
            ),
            "",
        ),
        container_gallery = container(
            &format!(
                r##"{heading}
<div class="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
  <figure class="sm:col-span-2"><img src="/images/residence-ivory.jpg" alt="Fictional penthouse living room opening to a private terrace pool at twilight" class="w-full" loading="lazy" width="1200" height="800" /><figcaption class="mt-3 font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Ivory Crest · penthouse terrace</figcaption></figure>
  <figure><img src="/images/residence-courtyard.jpg" alt="Fictional modern courtyard villa with a reflecting pool and warm ivory walls" class="w-full" loading="lazy" width="800" height="800" /><figcaption class="mt-3 font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Courtyard Villas · water court</figcaption></figure>
  <figure><img src="/images/residences/meridian-kokapet.jpg" alt="Fictional contemporary apartment residence in Kokapet with bronze glass balconies" class="w-full" loading="lazy" width="800" height="800" /><figcaption class="mt-3 font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Meridian · bronze balconies</figcaption></figure>
  <figure><img src="/images/residences/verde-narsingi.jpg" alt="Fictional premium villa in Narsingi with a private pool and deep verandahs" class="w-full" loading="lazy" width="800" height="800" /><figcaption class="mt-3 font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Verde Villa · garden court</figcaption></figure>
  <figure class="sm:col-span-2"><img src="/images/hero-elevora.jpg" alt="Fictional luxury residential tower in Hyderabad at blue hour" class="w-full" loading="lazy" width="1200" height="800" /><figcaption class="mt-3 font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Sky Gardens · blue hour</figcaption></figure>
</div>"##,
                heading = section_heading(
                    Some("Gallery"),
                    "Rooms with long views.",
                    Some(
                        "Illustrative imagery produced for the demonstration. No photograph depicts a real Elevora property."
                    ),
                    false
                ),
            ),
            "",
        ),
        container_testimonials = container(
            &format!(
                r##"{heading}<div class="mt-12 grid gap-6 md:grid-cols-3">{testimonials}</div>"##,
                heading = section_heading(
                    Some("Testimonials"),
                    "Fictional voices, real craft.",
                    Some("Every name and statement below is invented for the demonstration."),
                    false
                ),
                testimonials = testimonials,
            ),
            "",
        ),
        container_faq = container(
            &format!(
                r##"<div class="grid gap-12 lg:grid-cols-12"><div class="lg:col-span-4">{heading}</div><div class="lg:col-span-8">{faq}</div></div>"##,
                heading = section_heading(Some("FAQ"), "Answers before you ask.", None, false),
                faq = faq,
            ),
            "",
        ),
        container_contact = container(
            &format!(
                r##"<div class="grid gap-12 lg:grid-cols-12">
  <div class="lg:col-span-5">{heading}
    <address class="mt-8 space-y-4 text-sm not-italic leading-7 text-ivory/70">
      <p>Gachibowli, Hyderabad<br />Telangana 500032, India</p>
      <p>{email}<br />{phone}</p>
    </address>
    <p class="mt-6 max-w-sm text-xs leading-6 text-ivory/45">{notice}</p>
    <div class="mt-8 flex flex-wrap gap-3">
      <a href="/schedule-visit" class="inline-flex h-12 items-center bg-champagne px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight">Schedule a visit</a>
      <a href="/contact" class="inline-flex h-12 items-center border border-white/30 px-6 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory">Contact page</a>
    </div>
  </div>
  <div class="lg:col-span-7">
    <form action="/enquiries" method="post" class="border border-white/12 bg-white/[0.035] p-6 sm:p-8">
      <input type="hidden" name="kind" value="enquiry" />
      <input type="hidden" name="source" value="home" />
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/60">Name<input required minlength="2" maxlength="80" name="name" autocomplete="name" class="h-12 border border-white/20 bg-midnight px-4 font-sans text-sm normal-case tracking-normal text-ivory" /></label>
        <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/60">Email<input required type="email" name="email" autocomplete="email" class="h-12 border border-white/20 bg-midnight px-4 font-sans text-sm normal-case tracking-normal text-ivory" /></label>
        <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/60 sm:col-span-2">Phone (optional)<input name="phone" maxlength="20" autocomplete="tel" class="h-12 border border-white/20 bg-midnight px-4 font-sans text-sm normal-case tracking-normal text-ivory" /></label>
        <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/60 sm:col-span-2">How can we help?<textarea required minlength="10" maxlength="600" name="message" rows="4" class="border border-white/20 bg-midnight px-4 py-3 font-sans text-sm normal-case tracking-normal text-ivory"></textarea></label>
      </div>
      <label class="mt-4 flex items-start gap-3 text-xs leading-6 text-ivory/60"><input required type="checkbox" name="consent" value="yes" class="mt-1 h-4 w-4" />I understand this is a local demonstration and nothing is sent to Elevora or an agent.</label>
      <button type="submit" class="mt-6 inline-flex h-12 items-center bg-champagne px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight">Save local enquiry</button>
    </form>
    <form action="/enquiries" method="post" class="mt-4 flex flex-col gap-3 border border-white/12 p-6 sm:flex-row sm:items-end">
      <input type="hidden" name="kind" value="newsletter" />
      <input type="hidden" name="consent" value="yes" />
      <label class="flex flex-1 flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/60">Newsletter name<input required minlength="2" maxlength="80" name="name" class="h-11 border border-white/20 bg-midnight px-4 font-sans text-sm normal-case tracking-normal text-ivory" /></label>
      <label class="flex flex-1 flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/60">Email<input required type="email" name="email" class="h-11 border border-white/20 bg-midnight px-4 font-sans text-sm normal-case tracking-normal text-ivory" /></label>
      <button type="submit" class="inline-flex h-11 items-center border border-champagne px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">Subscribe locally</button>
    </form>
    <p class="mt-4 text-[10px] uppercase tracking-[0.18em] text-stone">Receipts are stored on this device and mirrored locally — no email is sent.</p>
  </div>
</div>"##,
                heading = section_heading(
                    Some("Contact &amp; visits"),
                    "Start a conversation.",
                    None,
                    true
                ),
                email = escape(site.s("email")),
                phone = escape(site.s("phone")),
                notice = escape(
                    "Demonstration contact details. The address, phone number and mailbox are fictional and are not monitored."
                ),
            ),
            "",
        ),
    );

    Page::new(
        "Elevora — Elevate the Way You Live.",
        site.s("description"),
        body,
    )
    .with_canonical("/")
}

#[must_use]
pub fn page_data(ctx: &Ctx<'_>) -> Value {
    let catalog = catalog();
    let listings = catalog
        .listings()
        .iter()
        .map(|listing| {
            let listing = Listing::new(listing);
            Value::obj(vec![
                ("id", Value::str(listing.id())),
                ("slug", Value::str(listing.slug())),
                ("title", Value::str(listing_title(ctx.overlay, listing))),
                ("priceInr", Value::num(listing_price(ctx.overlay, listing))),
                ("areaSqft", Value::num(listing.area())),
                ("locality", Value::str(listing.location().locality())),
                (
                    "bedrooms",
                    Value::Num(listing.bedrooms().map_or(0.0, |value| value as f64)),
                ),
                ("summary", Value::str(listing.summary().to_string())),
                ("image", Value::str(listing.image().src().to_string())),
                ("alt", Value::str(listing.image().alt().to_string())),
                ("path", Value::str(listing.path())),
                (
                    "amenities",
                    Value::Arr(
                        listing
                            .amenity_ids()
                            .iter()
                            .map(|id| Value::str((*id).to_string()))
                            .collect(),
                    ),
                ),
                ("featured", Value::Bool(listing.featured())),
                ("status", Value::str(listing.status().to_string())),
                ("priceLabel", Value::str(format_inr(listing.price()))),
                ("areaLabel", Value::str(format_area(listing.area()))),
            ])
        })
        .collect::<Vec<_>>();
    Value::obj(vec![("listings", Value::Arr(listings))])
}
