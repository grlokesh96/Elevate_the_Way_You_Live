//! `/admin/*` — the demonstration console.
//!
//! Every request reaching these functions has already been authorised by the
//! server against the stored profile role. The pages themselves only render.

use elevora_core::auth::Profile;
use elevora_core::booking::Booking;
use elevora_core::catalog::{Project, catalog};
use elevora_core::inventory::{self, UnitStatus};
use elevora_core::money::format_inr;
use elevora_core::store::{Enquiry, Overlay};

use crate::context::{Ctx, Page};
use crate::html::escape;
use crate::ui::{breadcrumbs, eyebrow, notice};

const SECTIONS: [(&str, &str); 8] = [
    ("/admin", "Overview"),
    ("/admin/properties", "Properties"),
    ("/admin/projects", "Projects"),
    ("/admin/apartments", "Apartments"),
    ("/admin/bookings", "Visits"),
    ("/admin/enquiries", "Enquiries"),
    ("/admin/customers", "Customers"),
    ("/admin/content", "Content"),
];

/// Everything the console renders, gathered once by the server.
pub struct AdminData<'a> {
    pub profiles: &'a [Profile],
    pub bookings: &'a [Booking],
    pub enquiries: &'a [Enquiry],
    pub overlay: &'a Overlay,
    pub store_path: &'a str,
    pub flash: Option<&'a str>,
    pub error: &'a str,
}

fn shell(
    ctx: &Ctx<'_>,
    active: &str,
    title: &str,
    intro: &str,
    data: &AdminData<'_>,
    body: &str,
) -> Page {
    let nav = SECTIONS
        .iter()
        .map(|(href, label)| {
            let current = *href == active;
            format!(
                r##"<a href="{href}" class="{classes}"{current}>{label}</a>"##,
                href = href,
                classes = if current {
                    "block border-l-2 border-champagne bg-white/5 px-4 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne"
                } else {
                    "block border-l-2 border-transparent px-4 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory/60 hover:text-ivory"
                },
                current = if current { " aria-current=\"page\"" } else { "" },
                label = escape(label),
            )
        })
        .collect::<String>();
    let status = if !data.error.is_empty() {
        notice(data.error, "error")
    } else {
        data.flash
            .map_or_else(String::new, |flash| notice(flash, "success"))
    };
    let html = format!(
        r##"<main id="main-content" class="bg-midnight">
<div class="mx-auto grid w-full max-w-[1600px] gap-0 lg:grid-cols-[240px_minmax(0,1fr)]">
  <aside class="border-b border-white/10 px-4 py-8 lg:min-h-screen lg:border-b-0 lg:border-r">
    <p class="px-4 font-sans text-[10px] uppercase tracking-[0.22em] text-champagne">Admin console</p>
    <nav class="mt-4 space-y-1" aria-label="Admin sections">{nav}</nav>
    <div class="mt-8 border-t border-white/10 px-4 pt-4">
      <p class="font-sans text-[9px] uppercase tracking-[0.16em] text-ivory/35">Signed in as</p>
      <p class="mt-1 text-xs text-ivory/70">{name}</p>
      <p class="text-[10px] text-ivory/40">{email}</p>
      <div class="mt-3 flex flex-col gap-2">
        <a href="/dashboard" class="font-sans text-[9px] uppercase tracking-[0.16em] text-ivory/60 underline decoration-champagne underline-offset-4">Customer view</a>
        <form method="post" action="/logout"><button type="submit" class="text-left font-sans text-[9px] uppercase tracking-[0.16em] text-ivory/60 underline decoration-champagne underline-offset-4">Sign out</button></form>
      </div>
      <p class="mt-4 text-[9px] leading-4 uppercase tracking-[0.14em] text-ivory/25">Role re-verified per request · store {store}</p>
    </div>
  </aside>
  <section class="px-5 py-8 sm:px-8">
    {crumbs}
    <div class="mt-4 flex flex-wrap items-end justify-between gap-4">
      <div>{eyebrow}<h1 class="mt-2 font-display text-4xl text-ivory">{title}</h1><p class="mt-2 max-w-2xl text-sm leading-7 text-ivory/55">{intro}</p></div>
      <a href="/" class="inline-flex h-10 items-center border border-white/25 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory">Public site</a>
    </div>
    <div class="mt-6 bg-ivory p-5 sm:p-7">{status}<div class="mt-4 text-midnight">{body}</div></div>
  </section>
</div>
</main>"##,
        nav = nav,
        name = escape(&ctx.display_name()),
        email = escape(
            ctx.profile
                .as_ref()
                .map_or("", |profile| profile.email.as_str())
        ),
        store = escape(data.store_path),
        crumbs = breadcrumbs(&[("Home", "/"), ("Admin", "/admin"), (title, "")]),
        eyebrow = eyebrow("Elevora · Staff only", "text-champagne"),
        title = escape(title),
        intro = escape(intro),
        status = status,
        body = body,
    );
    Page::new(title, "Demonstration admin console.", html).no_index()
}

fn stat(label: &str, value: impl std::fmt::Display, note: &str) -> String {
    format!(
        r##"<div class="border border-midnight/12 bg-white p-4"><p class="font-sans text-[9px] uppercase tracking-[0.18em] text-stone">{label}</p><p class="mt-1 font-display text-3xl">{value}</p><p class="mt-1 text-[10px] uppercase tracking-[0.14em] text-charcoal/40">{note}</p></div>"##,
        label = escape(label),
        value = value,
        note = escape(note),
    )
}

/// `/admin`
#[must_use]
pub fn overview(ctx: &Ctx<'_>, data: &AdminData<'_>) -> Page {
    let catalog = catalog();
    let units = inventory::with_overrides(&data.overlay.unit_status_overrides());
    let counts = inventory::counts(units.iter());
    let active_bookings = data
        .bookings
        .iter()
        .filter(|booking| booking.status.is_active())
        .count();
    let body = format!(
        r##"<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
  {listings}{bookings}{enquiries}{customers}
  {units}{available}{overrides}{projects}
</div>
<div class="mt-6 grid gap-4 lg:grid-cols-2">
  <div class="border border-midnight/12 bg-white p-5">
    <h2 class="font-display text-2xl">Latest demonstration visits</h2>
    <ul class="mt-3">{recent_bookings}</ul>
    <a href="/admin/bookings" class="mt-3 inline-block font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4">Manage all visits</a>
  </div>
  <div class="border border-midnight/12 bg-white p-5">
    <h2 class="font-display text-2xl">Latest enquiries</h2>
    <ul class="mt-3">{recent_enquiries}</ul>
    <a href="/admin/enquiries" class="mt-3 inline-block font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4">Manage enquiries</a>
  </div>
</div>
<div class="mt-6 border border-midnight/12 bg-white p-5">
  <h2 class="font-display text-2xl">Where changes appear</h2>
  <p class="mt-2 text-sm leading-7 text-charcoal/65">Listing overrides are applied to the public catalogue, detail pages, wishlist, comparison and account views through one shared overlay. Unit-status overrides feed the 3D explorer, the accessible list and the project page at the same time.</p>
</div>"##,
        listings = stat("Listings", catalog.listings().len(), "all fictional"),
        bookings = stat("Active visits", active_bookings, "capacity enforced"),
        enquiries = stat("Enquiries", data.enquiries.len(), "local only"),
        customers = stat("Accounts", data.profiles.len(), "demo store"),
        units = stat("Inventory units", counts.total(), "Sky Gardens"),
        available = stat("Available", counts.available, "in inventory"),
        overrides = stat("Overrides", data.overlay.override_count(), "admin edits"),
        projects = stat("Projects", catalog.projects().len(), "16 demonstration"),
        recent_bookings = if data.bookings.is_empty() {
            String::from(r##"<li class="text-sm text-charcoal/55">No visits yet.</li>"##)
        } else {
            data.bookings
                .iter()
                .rev()
                .take(5)
                .map(|booking| {
                    format!(
                        r##"<li class="flex flex-wrap items-baseline justify-between gap-2 border-b border-midnight/10 py-2 text-xs"><span class="text-charcoal/75">{reference} · {title}</span><span class="font-sans uppercase tracking-[0.14em] text-stone">{status} · {date}</span></li>"##,
                        reference = escape(&booking.reference),
                        title = escape(&booking.property_title),
                        status = escape(booking.status.as_str()),
                        date = escape(&booking.preferred_date),
                    )
                })
                .collect::<String>()
        },
        recent_enquiries = if data.enquiries.is_empty() {
            String::from(r##"<li class="text-sm text-charcoal/55">No enquiries yet.</li>"##)
        } else {
            data.enquiries
                .iter()
                .rev()
                .take(5)
                .map(|enquiry| {
                    format!(
                        r##"<li class="flex flex-wrap items-baseline justify-between gap-2 border-b border-midnight/10 py-2 text-xs"><span class="text-charcoal/75">{reference} · {name}</span><span class="font-sans uppercase tracking-[0.14em] text-stone">{status}</span></li>"##,
                        reference = escape(&enquiry.reference),
                        name = escape(&enquiry.name),
                        status = escape(&enquiry.status),
                    )
                })
                .collect::<String>()
        },
    );
    shell(
        ctx,
        "/admin",
        "Console overview",
        "Demonstration operations at a glance. No production credentials, no notifications, no external side effects.",
        data,
        &body,
    )
}

/// `/admin/properties`
#[must_use]
pub fn properties(ctx: &Ctx<'_>, data: &AdminData<'_>) -> Page {
    let rows = catalog()
        .listings()
        .iter()
        .map(|listing| {
            let id = listing.s("id");
            let title = data.overlay.listing_string(id, "title", listing.s("title"));
            let price = data
                .overlay
                .listing_number(id, "priceInr", listing.n("priceInr"));
            let status = data
                .overlay
                .listing_string(id, "status", listing.s("status"));
            let featured = data
                .overlay
                .listing_flag(id, "featured", listing.b("featured"));
            format!(
                r##"<tr class="border-b border-midnight/10 align-top">
  <th scope="row" class="py-3 pr-3 text-left"><p class="text-sm text-midnight">{title}</p><p class="font-sans text-[9px] uppercase tracking-[0.14em] text-stone">{slug}</p></th>
  <td class="py-3 pr-3 text-xs">{locality}</td>
  <td class="py-3 pr-3 text-xs">{price}</td>
  <td class="py-3 pr-3"><span class="font-sans text-[9px] uppercase tracking-[0.14em] text-stone">{status}</span></td>
  <td class="py-3">
    <form method="post" action="/admin/properties" class="flex flex-wrap items-end gap-2">
      <input type="hidden" name="listingId" value="{id}" />
      <label class="flex flex-col gap-1 font-sans text-[8px] uppercase tracking-[0.12em] text-stone">Title<input name="title" value="{title}" class="h-8 w-40 border border-midnight/15 bg-ivory px-2 font-sans text-[11px] normal-case" /></label>
      <label class="flex flex-col gap-1 font-sans text-[8px] uppercase tracking-[0.12em] text-stone">Price<input name="priceInr" type="number" min="0" step="50000" value="{price_raw}" class="h-8 w-28 border border-midnight/15 bg-ivory px-2 font-sans text-[11px]" /></label>
      <label class="flex flex-col gap-1 font-sans text-[8px] uppercase tracking-[0.12em] text-stone">Status<select name="status" class="h-8 border border-midnight/15 bg-ivory px-2 font-sans text-[11px] normal-case">{status_options}</select></label>
      <label class="flex items-center gap-1 font-sans text-[8px] uppercase tracking-[0.12em] text-stone"><input type="checkbox" name="featured"{featured} />Featured</label>
      <button type="submit" class="h-8 bg-midnight px-3 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] text-ivory">Save</button>
    </form>
  </td>
</tr>"##,
                title = escape(&title),
                slug = escape(listing.s("slug")),
                locality = escape(listing.get("location").map_or("", |location| location.s("locality"))),
                price = escape(&format_inr(price)),
                price_raw = crate::cards::number_label(price),
                status = escape(&status),
                status_options = ["available", "under-offer", "sold"]
                    .iter()
                    .map(|option| format!(
                        r##"<option value="{option}"{selected}>{option}</option>"##,
                        option = option,
                        selected = if *option == status { " selected" } else { "" },
                    ))
                    .collect::<String>(),
                id = escape(id),
                featured = if featured { " checked" } else { "" },
            )
        })
        .collect::<String>();
    let body = format!(
        r##"<div class="overflow-x-auto"><table class="w-full border-collapse"><caption class="sr-only">Editable demonstration listings</caption>
<thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Listing</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Locality</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Price</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Status</th><th scope="col" class="py-2 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Override</th></tr></thead>
<tbody>{rows}</tbody></table></div>
<p class="mt-4 text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">Overrides apply immediately to the catalogue, detail pages and account views. Clearing a field restores the fixture value.</p>"##,
    );
    shell(
        ctx,
        "/admin/properties",
        "Properties",
        "Edit titles, prices, status and featured placement. Changes are visible in public and customer views without a restart.",
        data,
        &body,
    )
}

/// `/admin/projects`
#[must_use]
pub fn projects(ctx: &Ctx<'_>, data: &AdminData<'_>) -> Page {
    let rows = catalog()
        .projects()
        .iter()
        .map(Project::new)
        .map(|project| {
            let name = data
                .overlay
                .project_string(project.id(), "name", project.name());
            let status = data
                .overlay
                .project_string(project.id(), "status", project.status());
            format!(
                r##"<tr class="border-b border-midnight/10"><th scope="row" class="py-2.5 pr-3 text-left text-sm text-midnight">{name}<span class="ml-2 font-sans text-[9px] uppercase tracking-[0.14em] text-stone">{slug}</span></th><td class="py-2.5 pr-3 text-xs">{locality}</td><td class="py-2.5"><form method="post" action="/admin/projects" class="flex flex-wrap items-end gap-2"><input type="hidden" name="projectId" value="{id}" /><label class="flex flex-col gap-1 font-sans text-[8px] uppercase tracking-[0.12em] text-stone">Name<input name="name" value="{name}" class="h-8 w-40 border border-midnight/15 bg-ivory px-2 font-sans text-[11px] normal-case" /></label><label class="flex flex-col gap-1 font-sans text-[8px] uppercase tracking-[0.12em] text-stone">Status<select name="status" class="h-8 border border-midnight/15 bg-ivory px-2 font-sans text-[11px] normal-case">{status_options}</select></label><button type="submit" class="h-8 bg-midnight px-3 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] text-ivory">Save</button></form></td></tr>"##,
                name = escape(&name),
                slug = escape(project.slug()),
                locality = escape(project.location().locality()),
                id = escape(project.id()),
                status_options = ["pre-launch", "under-construction", "ready", "sold-out"]
                    .iter()
                    .map(|option| format!(
                        r##"<option value="{option}"{selected}>{option}</option>"##,
                        option = option,
                        selected = if *option == status { " selected" } else { "" },
                    ))
                    .collect::<String>(),
            )
        })
        .collect::<String>();
    let body = format!(
        r##"<div class="overflow-x-auto"><table class="w-full border-collapse"><caption class="sr-only">Editable projects</caption><thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Project</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Locality</th><th scope="col" class="py-2 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Override</th></tr></thead><tbody>{rows}</tbody></table></div>"##,
    );
    shell(
        ctx,
        "/admin/projects",
        "Projects",
        "Rename projects or move their status; the public project index and detail pages read the same overlay.",
        data,
        &body,
    )
}

/// `/admin/apartments`
#[must_use]
pub fn apartments(ctx: &Ctx<'_>, data: &AdminData<'_>) -> Page {
    let units = inventory::with_overrides(&data.overlay.unit_status_overrides());
    let counts = inventory::counts(units.iter());
    let rows = units
        .iter()
        .filter(|unit| unit.tower_code == "A" && unit.floor_number == 12 || unit.id == "A-12-03")
        .map(|unit| {
            format!(
                r##"<tr class="border-b border-midnight/10"><th scope="row" class="py-2 pr-3 text-left font-sans text-[11px] text-midnight">{id}</th><td class="py-2 pr-3 text-xs">{config}</td><td class="py-2 pr-3 text-xs">{price}</td><td class="py-2 pr-3 font-sans text-[10px] uppercase tracking-[0.14em] text-stone">{status}</td><td class="py-2"><form method="post" action="/admin/apartments" class="flex items-end gap-2"><input type="hidden" name="unitId" value="{id}" /><select name="status" class="h-8 border border-midnight/15 bg-ivory px-2 font-sans text-[11px]">{options}</select><button type="submit" class="h-8 bg-midnight px-3 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] text-ivory">Set</button></form></td></tr>"##,
                id = escape(&unit.id),
                config = escape(unit.configuration),
                price = escape(&format_inr(unit.price_inr as f64)),
                status = escape(unit.status.label()),
                options = [UnitStatus::Available, UnitStatus::Sold, UnitStatus::Reserved, UnitStatus::Unavailable]
                    .iter()
                    .map(|option| format!(
                        r##"<option value="{value}"{selected}>{label}</option>"##,
                        value = option.as_str(),
                        selected = if *option == unit.status { " selected" } else { "" },
                        label = option.label(),
                    ))
                    .collect::<String>(),
            )
        })
        .collect::<String>();
    let body = format!(
        r##"<div class="grid gap-3 sm:grid-cols-4">{available}{sold}{reserved}{unavailable}</div>
<p class="mt-4 text-sm leading-7 text-charcoal/65">Showing tower A, floor 12 (plus {acceptance}). Use the explorer to reach other floors; overrides are keyed by unit id and survive regeneration.</p>
<div class="mt-4 overflow-x-auto"><table class="w-full border-collapse"><caption class="sr-only">Sky Gardens unit overrides</caption><thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Unit</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Config</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Price</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Status</th><th scope="col" class="py-2 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Override</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="mt-4 text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">Inventory stays deterministic: 240 units, FNV-1a availability, price bands by tower and floor.</p>"##,
        available = stat("Available", counts.available, "of 240"),
        sold = stat("Sold", counts.sold, "deterministic"),
        reserved = stat("Reserved", counts.reserved, "deterministic"),
        unavailable = stat("Unavailable", counts.unavailable, "deterministic"),
        acceptance = inventory::ACCEPTANCE_UNIT_ID,
        rows = rows,
    );
    shell(
        ctx,
        "/admin/apartments",
        "Apartments",
        "Override Sky Gardens unit availability. The explorer, the accessible list and the panel all read the same overlay.",
        data,
        &body,
    )
}

/// `/admin/bookings`
#[must_use]
pub fn bookings(ctx: &Ctx<'_>, data: &AdminData<'_>) -> Page {
    let rows = data
        .bookings
        .iter()
        .map(|booking| {
            format!(
                r##"<tr class="border-b border-midnight/10 align-top"><th scope="row" class="py-2.5 pr-3 text-left"><p class="font-sans text-[10px] uppercase tracking-[0.14em] text-midnight">{reference}</p><p class="text-[10px] text-charcoal/55">{name} · {email}</p></th><td class="py-2.5 pr-3 text-xs">{title}</td><td class="py-2.5 pr-3 text-xs">{date} · {slot}</td><td class="py-2.5 pr-3 text-xs">{visit_type} · {visitors}</td><td class="py-2.5 pr-3 font-sans text-[9px] uppercase tracking-[0.14em] text-stone">{status}</td><td class="py-2.5"><form method="post" action="/admin/bookings" class="flex items-end gap-2"><input type="hidden" name="bookingId" value="{id}" /><select name="status" class="h-8 border border-midnight/15 bg-ivory px-2 font-sans text-[11px]">{options}</select><button type="submit" class="h-8 bg-midnight px-3 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] text-ivory">Update</button></form></td></tr>"##,
                reference = escape(&booking.reference),
                name = escape(&booking.customer_name),
                email = escape(&booking.email),
                title = escape(&booking.property_title),
                date = escape(&booking.preferred_date),
                slot = escape(&elevora_core::booking::slot_label(&booking.time_slot)),
                visit_type = escape(&booking.visit_type),
                visitors = booking.visitors,
                status = escape(booking.status.as_str()),
                options = ["requested", "confirmed", "rescheduled", "cancelled", "completed"]
                    .iter()
                    .map(|option| format!(
                        r##"<option value="{option}"{selected}>{option}</option>"##,
                        option = option,
                        selected = if *option == booking.status.as_str() { " selected" } else { "" },
                    ))
                    .collect::<String>(),
                id = escape(&booking.id),
            )
        })
        .collect::<String>();
    let body = format!(
        r##"<div class="overflow-x-auto"><table class="w-full border-collapse"><caption class="sr-only">All demonstration visits</caption><thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Reference</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Residence</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">When</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Type</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Status</th><th scope="col" class="py-2 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Change</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="mt-4 text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">Cancelling frees a demonstration seat immediately. No notification is ever sent.</p>"##,
        rows = if rows.is_empty() {
            String::from(
                r##"<tr><td colspan="6" class="py-4 text-sm text-charcoal/55">No visits booked yet.</td></tr>"##,
            )
        } else {
            rows
        },
    );
    shell(
        ctx,
        "/admin/bookings",
        "Demonstration visits",
        "Review, confirm, complete or cancel local demonstration visits. Capacity is enforced by the store, not this page.",
        data,
        &body,
    )
}

/// `/admin/enquiries`
#[must_use]
pub fn enquiries(ctx: &Ctx<'_>, data: &AdminData<'_>) -> Page {
    let rows = data
        .enquiries
        .iter()
        .map(|enquiry| {
            format!(
                r##"<tr class="border-b border-midnight/10 align-top"><th scope="row" class="py-2.5 pr-3 text-left"><p class="font-sans text-[10px] uppercase tracking-[0.14em] text-midnight">{reference}</p><p class="text-[10px] text-charcoal/55">{kind} · {created}</p></th><td class="py-2.5 pr-3 text-xs"><p class="text-midnight">{name}</p><p class="text-charcoal/55">{email} · {phone}</p></td><td class="py-2.5 pr-3 text-xs">{summary}</td><td class="py-2.5 pr-3 font-sans text-[9px] uppercase tracking-[0.14em] text-stone">{status}</td><td class="py-2.5"><form method="post" action="/admin/enquiries" class="flex items-end gap-2"><input type="hidden" name="enquiryId" value="{id}" /><select name="status" class="h-8 border border-midnight/15 bg-ivory px-2 font-sans text-[11px]">{options}</select><button type="submit" class="h-8 bg-midnight px-3 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] text-ivory">Update</button></form></td></tr>"##,
                reference = escape(&enquiry.reference),
                kind = escape(&enquiry.kind),
                created = escape(&enquiry.created_at),
                name = escape(&enquiry.name),
                email = escape(&enquiry.email),
                phone = escape(&enquiry.phone),
                summary = escape(&enquiry.summary),
                status = escape(&enquiry.status),
                id = escape(&enquiry.id),
                options = ["new", "in-progress", "closed"]
                    .iter()
                    .map(|option| format!(
                        r##"<option value="{option}"{selected}>{option}</option>"##,
                        option = option,
                        selected = if *option == enquiry.status { " selected" } else { "" },
                    ))
                    .collect::<String>(),
            )
        })
        .collect::<String>();
    let body = format!(
        r##"<div class="overflow-x-auto"><table class="w-full border-collapse"><caption class="sr-only">Enquiries</caption><thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Reference</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Contact</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Summary</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Status</th><th scope="col" class="py-2 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Change</th></tr></thead><tbody>{rows}</tbody></table></div>"##,
        rows = if rows.is_empty() {
            String::from(
                r##"<tr><td colspan="5" class="py-4 text-sm text-charcoal/55">No enquiries yet.</td></tr>"##,
            )
        } else {
            rows
        },
    );
    shell(
        ctx,
        "/admin/enquiries",
        "Enquiries",
        "Contacts saved from the contact page and property panels. Nothing is emailed or forwarded.",
        data,
        &body,
    )
}

/// `/admin/customers`
#[must_use]
pub fn customers(ctx: &Ctx<'_>, data: &AdminData<'_>) -> Page {
    let rows = data
        .profiles
        .iter()
        .map(|profile| {
            let bookings = data
                .bookings
                .iter()
                .filter(|booking| booking.user_id == profile.id)
                .count();
            let enquiries = data
                .enquiries
                .iter()
                .filter(|enquiry| enquiry.user_id.as_deref() == Some(profile.id.as_str()))
                .count();
            format!(
                r##"<tr class="border-b border-midnight/10"><th scope="row" class="py-2.5 pr-3 text-left text-sm text-midnight">{name}<span class="ml-2 font-sans text-[9px] uppercase tracking-[0.14em] text-stone">{role}</span></th><td class="py-2.5 pr-3 text-xs">{email}</td><td class="py-2.5 pr-3 text-xs">{phone}</td><td class="py-2.5 pr-3 text-xs">{bookings}</td><td class="py-2.5 pr-3 text-xs">{enquiries}</td><td class="py-2.5 font-sans text-[9px] uppercase tracking-[0.14em] text-stone">{created}</td></tr>"##,
                name = escape(&profile.full_name),
                role = escape(match profile.role {
                    elevora_core::auth::UserRole::Admin => "admin",
                    elevora_core::auth::UserRole::Customer => "customer",
                }),
                email = escape(&profile.email),
                phone = escape(profile.phone.as_deref().unwrap_or("—")),
                bookings = bookings,
                enquiries = enquiries,
                created = escape(&profile.created_at),
            )
        })
        .collect::<String>();
    let body = format!(
        r##"<div class="overflow-x-auto"><table class="w-full border-collapse"><caption class="sr-only">Local demo accounts</caption><thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Account</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Email</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Phone</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Visits</th><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Enquiries</th><th scope="col" class="py-2 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Joined</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="mt-4 text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">Passwords are stored as salted SHA-256 hashes and never rendered. Roles are read from the server store, never from the browser.</p>"##,
    );
    shell(
        ctx,
        "/admin/customers",
        "Customers",
        "Local demonstration accounts with their visit and enquiry counts. No credentials are exposed.",
        data,
        &body,
    )
}

/// `/admin/content`
#[must_use]
pub fn content(ctx: &Ctx<'_>, data: &AdminData<'_>) -> Page {
    let keys = [
        ("hero.headline", "Homepage headline"),
        ("hero.description", "Homepage description"),
        ("demo.notice", "Demonstration notice"),
        ("contact.note", "Contact note"),
    ];
    let rows = keys
        .iter()
        .map(|(key, label)| {
            let value = data
                .overlay
                .content(key)
                .and_then(elevora_core::json::Value::as_str)
                .unwrap_or_default();
            let fallback = ctx.content(key).unwrap_or_default();
            format!(
                r##"<tr class="border-b border-midnight/10 align-top"><th scope="row" class="py-3 pr-3 text-left"><p class="text-sm text-midnight">{label}</p><p class="font-sans text-[9px] uppercase tracking-[0.14em] text-stone">{key}</p></th><td class="py-3"><form method="post" action="/admin/content" class="flex flex-col gap-2"><input type="hidden" name="key" value="{key}" /><textarea name="value" rows="2" class="border border-midnight/15 bg-ivory px-2 py-1 font-sans text-[11px]">{value}</textarea><div class="flex items-center gap-2"><button type="submit" class="h-8 bg-midnight px-3 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] text-ivory">Save</button><span class="font-sans text-[8px] uppercase tracking-[0.12em] text-stone">Fixture: {fallback}</span></div></form></td></tr>"##,
                label = escape(label),
                key = escape(key),
                value = escape(value),
                fallback = escape(&fallback),
            )
        })
        .collect::<String>();
    let body = format!(
        r##"<div class="overflow-x-auto"><table class="w-full border-collapse"><caption class="sr-only">Editable content keys</caption><thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-3 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Key</th><th scope="col" class="py-2 text-left font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Override</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="mt-4 text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">Blank values remove the override and fall back to the fixture copy.</p>"##,
    );
    shell(
        ctx,
        "/admin/content",
        "Content",
        "Override a handful of editorial strings. Public pages read these keys through the shared overlay.",
        data,
        &body,
    )
}
