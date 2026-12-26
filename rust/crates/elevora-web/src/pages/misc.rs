//! Editorial, legal, visit-booking and error pages.

use elevora_core::booking::SlotAvailability;
use elevora_core::catalog::catalog;
use elevora_core::money::format_inr;

use crate::context::{Ctx, Page};
use crate::html::escape;
use crate::ui::{breadcrumbs, container, eyebrow, notice, section_heading};

/// `/about`
#[must_use]
pub fn about(_ctx: &Ctx<'_>) -> Page {
    let catalog = catalog();
    let values = catalog
        .location_advantages()
        .iter()
        .enumerate()
        .map(|(index, advantage)| {
            format!(
                r##"<li class="border-t border-midnight/12 pt-5"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-champagne">{number:02}</p><h3 class="mt-2 font-display text-2xl">{title}</h3><p class="mt-2 text-sm leading-7 text-charcoal/65">{description}</p></li>"##,
                number = index + 1,
                title = escape(advantage.s("title")),
                description = escape(advantage.s("description")),
            )
        })
        .collect::<String>();
    let amenities = catalog
        .amenity_showcase()
        .iter()
        .take(6)
        .map(|amenity| {
            format!(
                r##"<li class="border border-midnight/12 bg-white p-5"><h3 class="font-display text-xl">{title}</h3><p class="mt-2 text-xs leading-6 text-charcoal/60">{description}</p></li>"##,
                title = escape(amenity.s("title")),
                description = escape(amenity.s("description")),
            )
        })
        .collect::<String>();
    let body = format!(
        r##"<main id="main-content">
<section class="relative bg-midnight pb-16 pt-32 text-ivory sm:pt-40">
  <div class="mx-auto grid w-full max-w-[1440px] gap-10 px-6 sm:px-10 lg:grid-cols-12 lg:items-end lg:px-16">
    <div class="lg:col-span-7">{crumbs}<div class="mt-6">{eyebrow}<h1 class="mt-4 font-display text-[clamp(3rem,7vw,6rem)] leading-[0.96]">A sense of place.</h1><p class="mt-6 max-w-2xl text-base leading-8 text-ivory/65">Elevora is a fictional Hyderabad developer used to demonstrate an architecture-led property experience. Every project, price, testimonial and consultant on this site is invented.</p></div></div>
    <div class="lg:col-span-5"><img src="/images/about-elevora.jpg" alt="Fictional Elevora courtyard at dusk" class="w-full" width="1200" height="900" /></div>
  </div>
</section>
<section class="bg-ivory py-16 sm:py-24">
  <div class="mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-16">
    <div class="grid gap-12 lg:grid-cols-12">
      <div class="lg:col-span-5">{heading}</div>
      <div class="lg:col-span-7 space-y-5 text-sm leading-8 text-charcoal/70">
        <p>Elevora designs around light, cross-ventilation and the Deccan plateau's long evenings. The demonstration catalogue holds fifteen listings across nine micro-markets, plus the 240-home Sky Gardens masterplan in Gachibowli.</p>
        <p>The studio model is deliberately small: a design team, a site team and a resident-care team that stays with a building after handover. Landscape, water and shade are treated as structure rather than decoration.</p>
        <p>This rebuild exists to prove the same experience can be served without a JavaScript framework runtime: routing, HTML, business rules and state all run in Rust, with optional WebGL for 3D. The data is fictional, and the numbers are illustrative.</p>
      </div>
    </div>
    <ul class="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{values}</ul>
    <div class="mt-16">{amenity_heading}<ul class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{amenities}</ul></div>
    <div class="mt-16 grid gap-6 border border-champagne/40 bg-champagne/10 p-8 lg:grid-cols-12">
      <div class="lg:col-span-7"><h2 class="font-display text-3xl">Explore the demonstration</h2><p class="mt-3 text-sm leading-7 text-charcoal/75">The catalogue is the quickest way in. The 3D explorer shows the full 240-home inventory; the virtual tour walks the dimensioned plans.</p></div>
      <div class="flex flex-wrap items-center gap-3 lg:col-span-5"><a href="/properties" class="inline-flex h-11 items-center bg-midnight px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Properties</a><a href="/explore-3d" class="inline-flex h-11 items-center border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">3D explorer</a></div>
    </div>
  </div>
</section>
</main>"##,
        crumbs = breadcrumbs(&[("Home", "/"), ("About", "")]),
        eyebrow = eyebrow("Elevora · Studio", "text-champagne"),
        heading = section_heading(
            Some("Our approach"),
            "Quiet buildings, honest material.",
            Some("A fictional practice, described in the same voice as the reference site."),
            false
        ),
        amenity_heading = section_heading(
            Some("Amenities"),
            "Shared spaces that earn their keep.",
            None,
            false
        ),
    );
    Page::new("About", "Elevora is a fictional Hyderabad developer; this page explains the demonstration studio and the Rust rebuild.", body)
        .with_canonical("/about")
}

/// `/contact`
#[must_use]
pub fn contact(ctx: &Ctx<'_>, sent: Option<&str>, error: &str) -> Page {
    let catalog = catalog();
    let site = catalog.site();
    let status = if !error.is_empty() {
        notice(error, "error")
    } else if let Some(reference) = sent {
        notice(
            &format!(
                "Enquiry saved locally as {reference}. No email, SMS or call was sent — this demonstration never contacts an agent."
            ),
            "success",
        )
    } else {
        String::new()
    };
    let topic_options = [
        ("general", "General enquiry"),
        ("property", "A specific residence"),
        ("project", "A project"),
        ("visit", "Scheduling a visit"),
        ("press", "Press or partnerships"),
        ("careers", "Careers"),
    ]
    .iter()
    .map(|(id, label)| {
        format!(
            r##"<option value="{id}">{label}</option>"##,
            id = id,
            label = escape(label)
        )
    })
    .collect::<String>();

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">{header}</section>
<section class="bg-ivory py-14 sm:py-20">
  <div class="mx-auto grid w-full max-w-[1200px] gap-10 px-6 sm:px-10 lg:grid-cols-12 lg:px-16">
    <div class="lg:col-span-7">
      {status}
      <form method="post" action="/contact" class="space-y-4 border border-midnight/12 bg-white p-6" data-contact-form>
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Name<input name="name" autocomplete="name" required minlength="2" value="{prefill_name}" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Email<input type="email" name="email" autocomplete="email" required value="{prefill_email}" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Phone<input name="phone" autocomplete="tel" inputmode="tel" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Topic<select name="topic" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal">{topic_options}</select></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60 sm:col-span-2">Message<textarea name="message" rows="5" required minlength="10" class="border border-midnight/15 bg-ivory px-3 py-2 font-sans text-sm normal-case tracking-normal"></textarea></label>
        </div>
        <label class="flex items-start gap-3 text-xs leading-6 text-charcoal/65"><input type="checkbox" name="consent" required class="mt-1" />I understand this is a fictional demonstration and no one will contact me.</label>
        <button type="submit" class="inline-flex h-11 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Save enquiry</button>
        <p class="text-[10px] uppercase tracking-[0.14em] text-stone">Enquiries are stored for your dashboard only · no notifications are sent</p>
      </form>
    </div>
    <aside class="lg:col-span-5 space-y-5">
      <div class="border border-midnight/12 bg-white p-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Studio</p><p class="mt-2 text-sm leading-7 text-charcoal/70">{location}<br />{email}<br />{phone}</p><p class="mt-3 text-[10px] uppercase tracking-[0.14em] text-stone">Reserved .example addresses · fictional details</p></div>
      <div class="border border-midnight/12 bg-white p-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Prefer to see it?</p><p class="mt-2 text-sm leading-7 text-charcoal/70">Demonstration visits run Monday to Saturday, Asia/Kolkata time, one to ninety days ahead. Sundays are closed.</p><a href="/schedule-visit" class="mt-3 inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-midnight">Schedule a visit</a></div>
      <div class="border border-champagne/40 bg-champagne/10 p-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-midnight">Data note</p><p class="mt-2 text-xs leading-6 text-charcoal/70">Guest enquiries from a signed-in session are scoped to that account. Nothing is shared between users, and admin visibility is verified server-side.</p></div>
    </aside>
  </div>
</section>
</main>"##,
        header = container(
            &format!(
                r##"{crumbs}<div class="mt-6 max-w-2xl">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.8rem,6vw,5rem)] leading-[0.98]">A conversation, at your pace.</h1><p class="mt-5 text-sm leading-7 text-ivory/60">Enquiries are written to the local demonstration store and appear in your dashboard. No agent is contacted.</p></div>"##,
                crumbs = breadcrumbs(&[("Home", "/"), ("Contact", "")]),
                eyebrow = eyebrow("Elevora · Contact", "text-champagne"),
            ),
            "",
        ),
        status = status,
        prefill_name = escape(&ctx.display_name()),
        prefill_email = escape(
            &ctx.profile
                .as_ref()
                .map(|profile| profile.email.clone())
                .unwrap_or_default()
        ),
        topic_options = topic_options,
        location = escape(site.s("location")),
        email = escape(site.s("email")),
        phone = escape(site.s("phone")),
    );
    Page::new(
        "Contact",
        "Save a local demonstration enquiry; no email or call is ever sent.",
        body,
    )
    .with_canonical("/contact")
}

/// `/privacy-policy` and `/terms`
#[must_use]
pub fn legal(_ctx: &Ctx<'_>, slug: &str) -> Option<Page> {
    let (title, intro, sections) = match slug {
        "privacy-policy" => (
            "Privacy Policy",
            "What this demonstration stores, where it lives and what it never does.",
            vec![
                (
                    "What we store",
                    "Guest wishlists, comparison, recently-viewed entries and tour preferences live in browser storage on your device. A signed-in account also keeps preferences, demonstration visits, enquiries and saved calculations in the local demonstration store.",
                ),
                (
                    "What we never do",
                    "This demonstration never sends email, SMS or push notifications, never contacts an agent on your behalf, and never sells data. No analytics or advertising scripts run on these pages.",
                ),
                (
                    "Who can see it",
                    "Your profile, visits and enquiries are scoped to your user id and re-checked server-side on every request. Administrators can see demonstration records for support purposes only.",
                ),
                (
                    "Your controls",
                    "Clearing site data removes guest collections. Signing out restores the guest copy unchanged. Theme and tour preferences can be reset from the tour page.",
                ),
                (
                    "Configuration",
                    "The reference deployment keeps PostgreSQL with Supabase row-level security. This rebuild preserves the schema contract; local demo accounts are isolated from configured Supabase projects.",
                ),
                (
                    "Contact",
                    "Questions about this demonstration can be saved through the contact form; reserved .example addresses are used throughout.",
                ),
            ],
        ),
        "terms" => (
            "Terms of Use",
            "This is a fictional demonstration, not an offer of sale or financial advice.",
            vec![
                (
                    "Demonstration status",
                    "Every property, price, availability, floor plan, testimonial, consultant and milestone is fictional. Nothing on this site constitutes an offer, invitation or valuation.",
                ),
                (
                    "Financial information",
                    "EMI and interior estimates are illustrative arithmetic using invented rates. They exclude taxes, fees and execution costs and are not financial advice.",
                ),
                (
                    "Availability",
                    "Sky Gardens availability is generated deterministically for demonstration. Administrators may override studio inventory; the public page and the 3D explorer always read the same source.",
                ),
                (
                    "Visits",
                    "Demonstration visits are capacity limited (three per slot), closed on Sundays, and bookable between one and ninety days ahead in Asia/Kolkata time. No visit is ever confirmed by a human.",
                ),
                (
                    "Acceptable use",
                    "Do not attempt to access another account's records, bypass role checks, or use these pages to misrepresent real property.",
                ),
                (
                    "Liability",
                    "The demonstration is provided as-is for evaluation. Fictional details must not be relied on for any property, financial or legal decision.",
                ),
            ],
        ),
        _ => return None,
    };

    let sections_html = sections
        .iter()
        .map(|(heading, body)| {
            format!(
                r##"<section class="border-t border-midnight/12 pt-6" id="{anchor}"><h2 class="font-display text-2xl">{heading}</h2><p class="mt-2 text-sm leading-8 text-charcoal/70">{body}</p></section>"##,
                anchor = anchor(heading),
                heading = escape(heading),
                body = escape(body),
            )
        })
        .collect::<String>();

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">{header}</section>
<section class="bg-ivory py-14 sm:py-20">
  <div class="mx-auto grid w-full max-w-[1100px] gap-10 px-6 sm:px-10 lg:grid-cols-12 lg:px-16">
    <div class="lg:col-span-3"><nav aria-label="On this page" class="sticky top-28 space-y-2">{toc}</nav></div>
    <div class="space-y-6 lg:col-span-9">{sections}</div>
  </div>
</section>
</main>"##,
        header = container(
            &format!(
                r##"{crumbs}<div class="mt-6 max-w-2xl">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,4.6rem)] leading-[1]">{title}</h1><p class="mt-5 text-sm leading-7 text-ivory/60">{intro}</p><p class="mt-3 font-sans text-[10px] uppercase tracking-[0.16em] text-ivory/40">Last updated 26 December 2026 · demonstration text</p></div>"##,
                crumbs = breadcrumbs(&[("Home", "/"), (title, "")]),
                eyebrow = eyebrow("Elevora · Legal", "text-champagne"),
                title = escape(title),
                intro = escape(intro),
            ),
            "",
        ),
        toc = sections
            .iter()
            .map(|(heading, _)| format!(
                r##"<a href="#{anchor}" class="block font-sans text-[10px] uppercase tracking-[0.16em] text-charcoal/60 hover:text-midnight">{heading}</a>"##,
                anchor = anchor(heading),
                heading = escape(heading),
            ))
            .collect::<String>(),
        sections = sections_html,
    );
    Some(Page::new(title, intro, body).with_canonical(&format!("/{slug}")))
}

fn anchor(heading: &str) -> String {
    heading
        .chars()
        .map(|character| {
            if character.is_ascii_alphanumeric() {
                character.to_ascii_lowercase()
            } else {
                '-'
            }
        })
        .collect::<String>()
        .split('-')
        .filter(|part| !part.is_empty())
        .collect::<Vec<_>>()
        .join("-")
}

/// Everything `/schedule-visit` needs from the server.
pub struct VisitView<'a> {
    pub property_slug: &'a str,
    pub property_title: &'a str,
    pub unit_id: &'a str,
    pub date: &'a str,
    pub dates: &'a [(String, String, bool)],
    pub slots: &'a [SlotAvailability],
    pub slot_capacity: usize,
    pub max_visitors: u32,
    pub error: &'a str,
    pub sent: Option<&'a str>,
    pub prefill_name: &'a str,
    pub prefill_email: &'a str,
    pub prefill_phone: &'a str,
}

/// `/schedule-visit`
#[must_use]
pub fn schedule_visit(_ctx: &Ctx<'_>, view: &VisitView<'_>) -> Page {
    let catalog = catalog();
    let property_options = catalog
        .listings()
        .iter()
        .map(|listing| {
            format!(
                r##"<option value="{slug}"{selected}>{title} · {price}</option>"##,
                slug = escape(listing.s("slug")),
                selected = if listing.s("slug") == view.property_slug {
                    " selected"
                } else {
                    ""
                },
                title = escape(listing.s("title")),
                price = escape(&format_inr(listing.n("priceInr"))),
            )
        })
        .collect::<String>();
    let visit_types = catalog
        .labels()
        .get("visitTypes")
        .and_then(|labels| labels.as_obj())
        .map(|labels| {
            labels
                .iter()
                .map(|(id, label)| {
                    format!(
                        r##"<option value="{id}">{label}</option>"##,
                        id = escape(id),
                        label = escape(label.as_str().unwrap_or(id)),
                    )
                })
                .collect::<String>()
        })
        .unwrap_or_default();
    let date_options = view
        .dates
        .iter()
        .map(|(iso, label, bookable)| {
            format!(
                r##"<option value="{iso}"{selected}{disabled}>{label}{suffix}</option>"##,
                iso = escape(iso),
                selected = if iso == view.date { " selected" } else { "" },
                disabled = if *bookable { "" } else { " disabled" },
                label = escape(label),
                suffix = if *bookable { "" } else { " · closed" },
            )
        })
        .collect::<String>();
    let slot_cards = view
        .slots
        .iter()
        .map(|slot| {
            let full = slot.available == 0;
            format!(
                r##"<li><label class="{classes}"><input type="radio" name="timeSlot" value="{id}"{disabled} class="sr-only" /><span class="font-sans text-[11px] font-medium">{label}</span><span class="mt-0.5 block font-sans text-[9px] uppercase tracking-[0.14em]">{remaining}</span></label></li>"##,
                classes = if full {
                    "block cursor-not-allowed border border-midnight/10 bg-midnight/5 px-3 py-2 text-charcoal/35"
                } else {
                    "block cursor-pointer border border-midnight/15 bg-white px-3 py-2 text-midnight hover:border-midnight"
                },
                id = escape(&slot.time_slot),
                disabled = if full { " disabled" } else { "" },
                label = escape(&elevora_core::booking::slot_label(&slot.time_slot)),
                remaining = if slot.is_closed {
                    "Closed".to_string()
                } else if full {
                    "Full".to_string()
                } else {
                    format!("{} of {} left", slot.available, slot.capacity)
                },
            )
        })
        .collect::<String>();

    let status = if !view.error.is_empty() {
        notice(view.error, "error")
    } else if let Some(reference) = view.sent {
        notice(
            &format!(
                "Demonstration visit {reference} saved. No confirmation email or call was sent; manage it from your dashboard."
            ),
            "success",
        )
    } else {
        String::new()
    };

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">{header}</section>
<section class="bg-ivory py-14 sm:py-20">
  <div class="mx-auto grid w-full max-w-[1300px] gap-10 px-6 sm:px-10 lg:grid-cols-12 lg:px-16">
    <div class="lg:col-span-7">
      {status}
      <form method="post" action="/schedule-visit" class="space-y-5 border border-midnight/12 bg-white p-6">
        <input type="hidden" name="unit" value="{unit}" />
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60 sm:col-span-2">Residence<select name="property" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal"><option value="">Choose a residence</option>{property_options}</select></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Visit type<select name="visitType" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal">{visit_types}</select></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Visitors<input type="number" name="visitors" min="1" max="{max_visitors}" value="2" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60 sm:col-span-2">Date<select name="date" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" onchange="this.form.method='get';this.form.submit()">{date_options}</select></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Name<input name="name" autocomplete="name" required minlength="2" value="{name}" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Email<input type="email" name="email" autocomplete="email" required value="{email}" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Phone<input name="phone" autocomplete="tel" inputmode="tel" required value="{phone}" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60 sm:col-span-2">Message (optional)<textarea name="message" rows="3" class="border border-midnight/15 bg-ivory px-3 py-2 font-sans text-sm normal-case tracking-normal"></textarea></label>
        </div>
        <fieldset><legend class="font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Time slot · Asia/Kolkata</legend><ul class="mt-3 grid gap-2 sm:grid-cols-4">{slot_cards}</ul></fieldset>
        <label class="flex items-start gap-3 text-xs leading-6 text-charcoal/65"><input type="checkbox" name="consent" required class="mt-1" />I understand no agent will be contacted and no notification will be sent.</label>
        <div class="flex flex-wrap items-center gap-3">
          <button type="submit" class="inline-flex h-11 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Save demonstration visit</button>
          <p class="font-sans text-[10px] uppercase tracking-[0.14em] text-stone">Three demonstrations per residence, date and slot</p>
        </div>
      </form>
    </div>
    <aside class="lg:col-span-5 space-y-5">
      <div class="border border-midnight/12 bg-white p-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Availability</p><p class="mt-2 text-sm leading-7 text-charcoal/70">Slots run 10:00–17:00 IST, Monday to Saturday, between one and ninety days ahead. Sundays are closed. Each slot holds {capacity} demonstrations.</p><p class="mt-3 font-sans text-[11px] uppercase tracking-[0.14em] text-midnight">{date_label}</p></div>
      <div class="border border-midnight/12 bg-white p-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Selected residence</p><p class="mt-2 font-display text-2xl">{property_title}</p>{unit_note}<p class="mt-2 text-[10px] uppercase tracking-[0.14em] text-stone">{booking_notice}</p></div>
      <div class="border border-champagne/40 bg-champagne/10 p-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-midnight">What happens next</p><ol class="mt-2 space-y-1 text-xs leading-6 text-charcoal/70"><li>1. The visit is saved to the local demonstration store.</li><li>2. It appears in your dashboard with a reference.</li><li>3. You can reschedule or cancel, which frees the slot.</li></ol></div>
    </aside>
  </div>
</section>
</main>"##,
        header = container(
            &format!(
                r##"{crumbs}<div class="mt-6 max-w-2xl">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,4.8rem)] leading-[1]">A time to see, a place to belong.</h1><p class="mt-5 text-sm leading-7 text-ivory/60">Physical and virtual visits run on a fictional calendar. Capacity, duplicate rejection, rescheduling and cancellation are enforced by the server.</p></div>"##,
                crumbs = breadcrumbs(&[("Home", "/"), ("Schedule a visit", "")]),
                eyebrow = eyebrow("Elevora · Visits", "text-champagne"),
            ),
            "",
        ),
        status = status,
        property_options = property_options,
        visit_types = visit_types,
        max_visitors = view.max_visitors,
        date_options = date_options,
        unit = escape(view.unit_id),
        name = escape(view.prefill_name),
        email = escape(view.prefill_email),
        phone = escape(view.prefill_phone),
        slot_cards = slot_cards,
        capacity = view.slot_capacity,
        date_label = escape(
            &view
                .dates
                .iter()
                .find(|(iso, _, _)| iso == view.date)
                .map_or_else(|| view.date.to_string(), |(_, label, _)| label.clone())
        ),
        property_title = escape(if view.property_title.is_empty() {
            "Not selected"
        } else {
            view.property_title
        }),
        unit_note = if view.unit_id.is_empty() {
            String::new()
        } else {
            format!(
                r##"<p class="mt-1 font-sans text-[10px] uppercase tracking-[0.14em] text-stone">Sky Gardens residence {}</p>"##,
                escape(view.unit_id)
            )
        },
        booking_notice = escape(
            catalog
                .labels()
                .get("bookingDemoNotice")
                .and_then(elevora_core::json::Value::as_str)
                .unwrap_or_default()
        ),
    );
    Page::new(
        "Schedule a visit",
        "Book a demonstration visit with server-enforced capacity, duplicate rejection and cancellation.",
        body,
    )
    .with_canonical("/schedule-visit")
}

/// `/offline`
#[must_use]
pub fn offline() -> Page {
    let body = format!(
        r##"<main id="main-content" class="min-h-screen bg-midnight text-ivory">
  <div class="mx-auto flex min-h-screen w-full max-w-[900px] flex-col justify-center px-6 py-24 text-center">
    {}
    <p class="font-sans text-[11px] uppercase tracking-[0.3em] text-champagne">Elevora · Offline</p>
    <h1 class="mt-6 font-display text-[clamp(2.8rem,7vw,5rem)] leading-[1]">You are offline.</h1>
    <p class="mx-auto mt-6 max-w-xl text-sm leading-8 text-ivory/60">The shell of this page is cached, so previously visited pages and your saved shortlist stay available. New requests will resume when the connection returns.</p>
    <div class="mt-8 flex flex-wrap justify-center gap-3">
      <a href="/" class="inline-flex h-12 items-center bg-champagne px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Try home</a>
      <a href="/wishlist" class="inline-flex h-12 items-center border border-white/25 px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Open wishlist</a>
    </div>
    <p class="mt-10 text-[10px] uppercase tracking-[0.16em] text-ivory/30">Guest data is local · no network required</p>
  </div>
</main>"##,
        crate::ui::logo(true)
    );
    Page::new("Offline", "A cached offline shell for Elevora.", body).no_index()
}

/// 404 page.
#[must_use]
pub fn not_found(ctx: &Ctx<'_>) -> Page {
    let _ = ctx;
    let body = r##"<main id="main-content">
  <div class="mx-auto flex min-h-[80vh] w-full max-w-[1000px] flex-col justify-center px-6 py-24">
    <p class="font-sans text-[11px] uppercase tracking-[0.3em] text-champagne">Error 404</p>
    <h1 class="mt-6 font-display text-[clamp(3rem,8vw,6rem)] leading-[0.96]">This address does not exist.</h1>
    <p class="mt-6 max-w-xl text-sm leading-8 text-charcoal/65">The link may be mistyped, or the demonstration listing may have moved. The catalogue, projects and tools are all reachable from here.</p>
    <div class="mt-8 flex flex-wrap gap-3">
      <a href="/properties" class="inline-flex h-12 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Browse properties</a>
      <a href="/" class="inline-flex h-12 items-center border border-midnight/20 px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Home</a>
      <a href="/contact" class="inline-flex h-12 items-center border border-midnight/20 px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Contact</a>
    </div>
    <div class="mt-12 grid gap-4 sm:grid-cols-3">
      <a class="border border-midnight/12 bg-white p-5" href="/explore-3d"><span class="font-display text-xl">3D explorer</span><span class="mt-1 block text-xs text-charcoal/60">240 Sky Gardens homes</span></a>
      <a class="border border-midnight/12 bg-white p-5" href="/floor-plans"><span class="font-display text-xl">Floor plans</span><span class="mt-1 block text-xs text-charcoal/60">Six dimensioned layouts</span></a>
      <a class="border border-midnight/12 bg-white p-5" href="/emi-calculator"><span class="font-display text-xl">EMI calculator</span><span class="mt-1 block text-xs text-charcoal/60">Schedules and CSV export</span></a>
    </div>
  </div>
</main>"##.to_string();
    Page::new("Page not found", "The requested page does not exist.", body)
        .with_status(404)
        .no_index()
}

/// Branded 500 page.
#[must_use]
pub fn error_page(status: u16) -> Page {
    let body = format!(
        r##"<main id="main-content">
  <div class="mx-auto flex min-h-[80vh] w-full max-w-[1000px] flex-col justify-center px-6 py-24">
    <p class="font-sans text-[11px] uppercase tracking-[0.3em] text-champagne">Error {status}</p>
    <h1 class="mt-6 font-display text-[clamp(3rem,8vw,6rem)] leading-[0.96]">Something went wrong on our side.</h1>
    <p class="mt-6 max-w-xl text-sm leading-8 text-charcoal/65">The page could not be rendered. Guest data on this device is untouched; try again or return home.</p>
    <div class="mt-8 flex flex-wrap gap-3"><a href="/" class="inline-flex h-12 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Home</a><a href="/properties" class="inline-flex h-12 items-center border border-midnight/20 px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Properties</a></div>
  </div>
</main>"##
    );
    Page::new("Something went wrong", "A branded error page.", body)
        .with_status(status)
        .no_index()
}

/// `/sitemap.xml`
#[must_use]
pub fn sitemap(base: &str) -> String {
    let catalog = catalog();
    let mut urls = vec![
        "/".to_string(),
        "/properties".to_string(),
        "/projects".to_string(),
        "/explore-3d".to_string(),
        "/floor-plans".to_string(),
        "/virtual-tour".to_string(),
        "/emi-calculator".to_string(),
        "/about".to_string(),
        "/contact".to_string(),
        "/schedule-visit".to_string(),
        "/privacy-policy".to_string(),
        "/terms".to_string(),
    ];
    urls.extend(
        catalog
            .listings()
            .iter()
            .map(|listing| format!("/properties/{}", listing.s("slug"))),
    );
    urls.extend(
        catalog
            .projects()
            .iter()
            .map(|project| format!("/projects/{}", project.s("slug"))),
    );
    let entries = urls
        .iter()
        .map(|path| {
            format!(
                "<url><loc>{base}{path}</loc><changefreq>weekly</changefreq></url>",
                base = escape(base),
                path = escape(path)
            )
        })
        .collect::<String>();
    format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">{entries}</urlset>\n"
    )
}

/// `/robots.txt`
#[must_use]
pub fn robots(base: &str) -> String {
    format!(
        "User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /admin\nDisallow: /api/\nSitemap: {base}/sitemap.xml\n"
    )
}

/// `/manifest.webmanifest`
#[must_use]
pub fn manifest() -> String {
    let site = catalog().site();
    format!(
        r##"{{"name":"{name}","short_name":"{name}","description":"{description}","start_url":"/","display":"standalone","background_color":"#0b0b0b","theme_color":"#0b0b0b","icons":[{{"src":"/icon.svg","sizes":"any","type":"image/svg+xml","purpose":"any"}}]}}"##,
        name = escape(site.s("name")),
        description = escape(site.s("description")),
    )
}

/// Service worker: cache the shell and previously visited pages, fall back to `/offline`.
#[must_use]
pub fn service_worker() -> String {
    const WORKER: &str = r##"const CACHE = "elevora-rust-v1";
const SHELL = ["/", "/offline", "/static/css/elevora.css", "/static/js/elevora.js", "/icon.svg"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request).then((response) => {
      if (response.ok && !request.url.includes("/api/")) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request).then((cached) => cached || caches.match("/offline")))
  );
});
"##;
    WORKER.to_string()
}
