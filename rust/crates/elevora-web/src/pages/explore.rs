//! `/explore-3d` — the Sky Gardens tower explorer.
//!
//! The URL is the single source of truth for tower, floor, apartment and
//! floor isolation. The server renders the same selection the 3D scene shows,
//! plus a complete accessible list and an availability panel, so the page works
//! with WebGL disabled, with reduced motion, and while offline.

use elevora_core::explorer::{
    self, CAMERA_VIEWS, Selection, build_url, label, select_floor, select_tower,
};
use elevora_core::inventory::{
    self, ACCEPTANCE_UNIT_ID, INVENTORY_FLOOR_COUNT, InventoryUnit, UnitStatus,
};
use elevora_core::money::{format_area, format_crore, format_inr};

use crate::cards::{availability_badge, inventory_row};
use crate::context::{Ctx, Page};
use crate::html::{classes, escape};
use crate::ui::{breadcrumbs, container, eyebrow};

const VIEW_LABELS: [(&str, &str); 5] = CAMERA_VIEWS;

/// `/explore-3d`
#[must_use]
pub fn page(ctx: &Ctx<'_>) -> Page {
    let selection = explorer::parse_selection(&ctx.raw_query);
    let units = inventory::with_overrides(&ctx.overlay.unit_status_overrides());
    let tower = inventory::tower_by_code(&selection.tower).unwrap_or(&inventory::TOWERS[0]);
    let floor_units = inventory::for_floor(&units, &selection.tower, selection.floor);
    let selected = selection
        .unit_id
        .as_deref()
        .and_then(|id| inventory::find(&units, id).cloned());
    let floor_counts = inventory::counts(floor_units.iter().copied());
    let tower_counts = inventory::counts(inventory::for_tower(&units, &selection.tower));
    let share_url = build_url("/explore-3d", &selection);

    let tower_tabs = inventory::TOWERS
        .iter()
        .map(|tower| {
            let next = select_tower(&selection, tower.code);
            let url = build_url("/explore-3d", &next);
            let active = tower.code == selection.tower;
            format!(
                r##"<a href="{url}" class="{classes}"{current}><span class="font-display text-2xl leading-none">{code}</span><span class="mt-1 block font-sans text-[9px] uppercase tracking-[0.18em]">{name}</span></a>"##,
                url = escape(&url),
                classes = classes(&[
                    "flex min-w-[7rem] flex-col items-start border px-4 py-3 transition-colors",
                    if active {
                        "border-champagne bg-champagne/15 text-champagne"
                    } else {
                        "border-white/15 text-ivory/70 hover:border-white/40"
                    }
                ]),
                current = if active { " aria-current=\"page\"" } else { "" },
                code = escape(tower.code),
                name = escape(tower.name),
            )
        })
        .collect::<String>();

    let floor_buttons = (1..=INVENTORY_FLOOR_COUNT)
        .map(|floor| {
            let next = select_floor(&selection.tower, floor);
            let url = build_url("/explore-3d", &next);
            let active = floor == selection.floor;
            format!(
                r##"<a href="{url}" class="{classes}"{current} aria-label="Floor {floor}">{floor:02}</a>"##,
                url = escape(&url),
                classes = classes(&[
                    "flex h-9 w-9 items-center justify-center border font-sans text-[10px] transition-colors",
                    if active {
                        "border-champagne bg-champagne text-midnight"
                    } else {
                        "border-white/15 text-ivory/60 hover:border-white/40 hover:text-ivory"
                    }
                ]),
                current = if active { " aria-current=\"page\"" } else { "" },
            )
        })
        .collect::<String>();

    let floor_list = floor_units
        .iter()
        .map(|unit| inventory_row(unit, selection.unit_id.as_deref() == Some(unit.id.as_str())))
        .collect::<String>();

    let all_units = inventory::for_tower(&units, &selection.tower)
        .iter()
        .map(|unit| inventory_row(unit, selection.unit_id.as_deref() == Some(unit.id.as_str())))
        .collect::<String>();

    let panel = selected.map_or_else(
        || {
            format!(
                r##"<div data-unit-panel class="border border-white/15 bg-charcoal/60 p-6">
  <p class="font-sans text-[10px] uppercase tracking-[0.22em] text-champagne">Floor {floor}</p>
  <h2 class="mt-3 font-display text-3xl text-ivory">Choose a residence</h2>
  <p class="mt-3 text-sm leading-7 text-ivory/60">Select any apartment from the scene, the floor list, or open the deep link for {acceptance}. {available} of {total} homes on this floor are available in the demonstration inventory.</p>
  <div class="mt-5 flex flex-wrap gap-2">
    <a href="{acceptance_url}" class="inline-flex h-10 items-center bg-champagne px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">Open {acceptance}</a>
    <a href="/projects/elevora-sky-gardens" class="inline-flex h-10 items-center border border-white/25 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory">Project overview</a>
  </div>
</div>"##,
                floor = selection.floor,
                acceptance = ACCEPTANCE_UNIT_ID,
                acceptance_url = escape(&build_url(
                    "/explore-3d",
                    &explorer::select_unit(
                        units
                            .iter()
                            .find(|unit| unit.id == ACCEPTANCE_UNIT_ID)
                            .unwrap_or(&units[0])
                    )
                )),
                available = floor_counts.available,
                total = floor_counts.total(),
            )
        },
        |unit| unit_panel(ctx, &unit, &selection),
    );

    let legend = [
        UnitStatus::Available,
        UnitStatus::Sold,
        UnitStatus::Reserved,
        UnitStatus::Unavailable,
    ]
    .iter()
    .map(|status| {
        format!(
            r##"<li class="flex items-center gap-2 font-sans text-[10px] uppercase tracking-[0.16em] text-ivory/60"><span class="h-2 w-2 rounded-full" style="background:{color}"></span>{label} · {count}</li>"##,
            color = status.color(),
            label = escape(status.label()),
            count = match status {
                UnitStatus::Available => floor_counts.available,
                UnitStatus::Sold => floor_counts.sold,
                UnitStatus::Reserved => floor_counts.reserved,
                UnitStatus::Unavailable => floor_counts.unavailable,
            }
        )
    })
    .collect::<String>();

    let camera_controls = VIEW_LABELS
        .iter()
        .map(|(view, view_label)| {
            format!(
                r##"<button type="button" data-camera-view="{view}" aria-pressed="{pressed}" class="h-9 border px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] {classes}">{label}</button>"##,
                view = view,
                pressed = if *view == "perspective" { "true" } else { "false" },
                classes = if *view == "perspective" {
                    "border-champagne bg-champagne/15 text-champagne"
                } else {
                    "border-white/20 text-ivory/70 hover:border-white/40"
                },
                label = escape(view_label),
            )
        })
        .collect::<String>();

    let is_isolated = selection.isolated_floor == Some(selection.floor);
    let isolate_url = escape(&explorer::build_url(
        "/explore-3d",
        &Selection {
            isolated_floor: if is_isolated {
                None
            } else {
                Some(selection.floor)
            },
            ..selection.clone()
        },
    ));

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-10 pt-32 text-ivory sm:pt-40">
  {header}
</section>
<section class="bg-midnight pb-16">
  <div class="mx-auto grid w-full max-w-[1600px] gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8">
    <div class="min-w-0">
      <div class="flex flex-wrap items-center gap-3">{tower_tabs}</div>
      <div class="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-2"><span class="font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/50">Floor</span><div class="flex flex-wrap gap-1.5">{floor_buttons}</div></div>
        <div class="flex flex-wrap items-center gap-2">
          <a href="{isolate_url}" class="h-9 border px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] {isolate_class}" aria-pressed="{isolated}">Isolate floor</a>
          <button type="button" data-toggle-night class="h-9 border border-white/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-ivory/70 hover:border-white/40" aria-pressed="false">Night</button>
          <button type="button" data-reset-view class="h-9 border border-white/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-ivory/70 hover:border-white/40">Reset</button>
        </div>
      </div>
      <div class="mt-3 flex flex-wrap gap-2">{camera_controls}</div>
      <div
        class="relative mt-5 min-h-[420px] overflow-hidden border border-white/10 bg-charcoal lg:min-h-[620px]"
        data-explorer-scene
        data-tower="{tower_code}"
        data-floor="{floor}"
        data-unit="{unit_id}"
        data-isolate="{isolate}"
        data-reduced-motion="respect"
        aria-label="Sky Gardens 3D explorer scene"
        role="img"
      >
        <img src="/images/hero-elevora.jpg" alt="Poster of three Sky Gardens towers at dusk; the interactive scene loads on demand." class="absolute inset-0 h-full w-full object-cover opacity-40" loading="lazy" width="1600" height="900" />
        <div class="absolute inset-0 grid place-items-center p-6 text-center">
          <div>
            <p class="font-sans text-[10px] uppercase tracking-[0.24em] text-champagne">Tower {tower_code} · Floor {floor}</p>
            <p class="mt-3 font-display text-3xl text-ivory">{selection_label}</p>
            <button type="button" data-scene-start class="mt-5 inline-flex h-11 items-center bg-champagne px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Load interactive scene</button>
            <p class="mt-3 text-[10px] uppercase tracking-[0.16em] text-ivory/45">Optional WebGL · keyboard and list access never depend on it</p>
          </div>
        </div>
        <div data-scene-status class="absolute left-3 top-3 bg-midnight/80 px-3 py-2 font-sans text-[9px] uppercase tracking-[0.18em] text-ivory/60" aria-live="polite">Static preview</div>
        <div data-scene-tooltip class="pointer-events-none absolute hidden bg-midnight/95 px-3 py-2 font-sans text-[10px] text-ivory"></div>
      </div>
      <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
        <ul class="flex flex-wrap items-center gap-4">{legend}</ul>
        <p class="font-sans text-[10px] uppercase tracking-[0.16em] text-ivory/45">Tower {tower_code}: {tower_available} of {tower_total} available</p>
      </div>
      <form method="get" action="/explore-3d" class="mt-4 flex flex-wrap items-end gap-2" aria-label="Deep link to a residence">
        <label class="font-sans text-[10px] uppercase tracking-[0.18em] text-ivory/50">Tower<input name="tower" value="{tower_code}" maxlength="1" class="h-9 w-14 border border-white/20 bg-transparent px-2 font-sans text-xs text-ivory" /></label>
        <label class="font-sans text-[10px] uppercase tracking-[0.18em] text-ivory/50">Floor<input name="floor" type="number" min="1" max="20" value="{floor}" class="h-9 w-20 border border-white/20 bg-transparent px-2 font-sans text-xs text-ivory" /></label>
        <label class="font-sans text-[10px] uppercase tracking-[0.18em] text-ivory/50">Unit<input name="unit" value="{unit_id_raw}" placeholder="A-12-03" class="h-9 w-32 border border-white/20 bg-transparent px-2 font-sans text-xs text-ivory" /></label>
        <button type="submit" class="h-9 bg-champagne px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">Go</button>
      </form>
    </div>
    <aside class="min-w-0">
      {panel}
      <div class="mt-5 border border-white/15 bg-charcoal/60 p-4">
        <div class="flex items-center justify-between"><h2 class="font-sans text-[10px] uppercase tracking-[0.2em] text-champagne">Floor {floor} · {floor_available} available</h2><span class="font-sans text-[10px] text-ivory/40">4 homes</span></div>
        <ul class="mt-3 space-y-1">{floor_list}</ul>
      </div>
      <details class="mt-5 border border-white/15 bg-charcoal/60 p-4">
        <summary class="cursor-pointer font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/70">Tower {tower_code} · all 80 residences</summary>
        <ul class="mt-3 max-h-80 space-y-1 overflow-y-auto pr-1">{all_units}</ul>
      </details>
      <p class="mt-5 text-[10px] leading-5 uppercase tracking-[0.14em] text-ivory/35">Demonstration inventory · prices fictional · availability generated deterministically · share <a class="text-champagne underline underline-offset-4" href="{share_url}">{share_url}</a></p>
    </aside>
  </div>
</section>
</main>"##,
        header = container(
            &format!(
                r##"{crumbs}
<div class="mt-6 flex flex-wrap items-end justify-between gap-6">
  <div class="max-w-3xl">
    {eyebrow}
    <h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.98]">Three towers.</h1>
    <p class="mt-5 max-w-2xl text-sm leading-7 text-ivory/60">Three towers, twenty floors and four homes per floor — 240 deterministic residences with live availability, prices and floor plans. The URL carries the selection, so every view is shareable, reloadable and reachable without WebGL.</p>
  </div>
  <a href="/floor-plans" class="inline-flex h-11 items-center border border-white/25 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Floor plans</a>
</div>"##,
                crumbs = breadcrumbs(&[
                    ("Home", "/"),
                    ("Projects", "/projects"),
                    ("Sky Gardens", "/projects/elevora-sky-gardens"),
                    ("3D explorer", ""),
                ]),
                eyebrow = eyebrow(
                    &format!("Tower {} · {} residences", tower.code, tower.name),
                    "text-champagne"
                ),
            ),
            "",
        ),
        tower_tabs = tower_tabs,
        floor_buttons = floor_buttons,
        camera_controls = camera_controls,
        isolate_url = isolate_url,
        isolate_class = if is_isolated {
            "border-champagne bg-champagne text-midnight"
        } else {
            "border-white/20 text-ivory/70 hover:border-white/40"
        },
        isolated = is_isolated,
        tower_code = escape(&selection.tower),
        floor = selection.floor,
        unit_id = escape(selection.unit_id.as_deref().unwrap_or("")),
        unit_id_raw = escape(selection.unit_id.as_deref().unwrap_or("")),
        isolate = selection
            .isolated_floor
            .map_or_else(String::new, |floor| floor.to_string()),
        selection_label = escape(&label(&selection)),
        legend = legend,
        tower_available = tower_counts.available,
        tower_total = tower_counts.total(),
        panel = panel,
        floor_available = floor_counts.available,
        floor_list = floor_list,
        all_units = all_units,
        share_url = escape(&share_url),
    );

    Page::new(
        format!("{} · Sky Gardens 3D explorer", label(&selection)),
        "Explore all 240 deterministic Sky Gardens residences in tower, floor and apartment views, with an accessible list and shareable deep links.",
        body,
    )
    .with_canonical("/explore-3d")
}

fn unit_panel(ctx: &Ctx<'_>, unit: &InventoryUnit, selection: &Selection) -> String {
    let status = ctx
        .overlay
        .unit_status(&unit.id)
        .unwrap_or(unit.status.clone());
    let plan = elevora_core::catalog::catalog()
        .floor_plan_for_inventory_unit(unit.sequence, unit.configuration);
    let plan_id = plan.s("id");
    let rooms = unit
        .room_ids
        .iter()
        .filter_map(|id| {
            plan.get("rooms")
                .and_then(|rooms| rooms.as_arr())
                .and_then(|rooms| rooms.iter().find(|room| room.s("id") == id))
        })
        .map(|room| {
            format!(
                r##"<li class="flex items-baseline justify-between gap-3 border-b border-white/10 py-1.5 text-[11px]"><span class="text-ivory/70">{name}</span><span class="font-sans text-ivory/45">{dimensions}</span></li>"##,
                name = escape(&elevora_core::catalog::tour_room_label(room)),
                dimensions = escape(&elevora_core::catalog::room_dimension_label(room)),
            )
        })
        .collect::<String>();

    let visit_action = if status == UnitStatus::Available {
        format!(
            r##"<a href="/schedule-visit?property=aurum-sky-1204-gachibowli&amp;unit={id}" class="inline-flex h-11 items-center bg-champagne px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">Schedule a visit</a>"##,
            id = escape(&unit.id)
        )
    } else {
        format!(
            r##"<p class="border border-white/15 px-4 py-3 text-[11px] leading-5 text-ivory/55">This residence is {status}. Demonstrations cannot be booked for it; availability is generated deterministically and can only be changed by an administrator.</p>"##,
            status = escape(&status.label().to_lowercase())
        )
    };

    let mut links = String::new();
    if let Some(previous) = selection.floor.checked_sub(1).filter(|floor| *floor >= 1) {
        links.push_str(&format!(
            r##"<a href="{url}" class="h-8 border border-white/20 px-2 py-1.5 font-sans text-[9px] uppercase tracking-[0.14em] text-ivory/60 hover:border-white/40" rel="prev">↓ Floor {previous}</a>"##,
            url = escape(&build_url("/explore-3d", &select_floor(&selection.tower, previous))),
        ));
    }
    if let Some(next) = (selection.floor < INVENTORY_FLOOR_COUNT).then_some(selection.floor + 1) {
        links.push_str(&format!(
            r##"<a href="{url}" class="h-8 border border-white/20 px-2 py-1.5 font-sans text-[9px] uppercase tracking-[0.14em] text-ivory/60 hover:border-white/40" rel="next">↑ Floor {next}</a>"##,
            url = escape(&build_url("/explore-3d", &select_floor(&selection.tower, next))),
        ));
    }

    format!(
        r##"<div data-unit-panel data-unit-id="{id}" class="border border-white/15 bg-charcoal/60">
  <div class="relative aspect-[4/3] overflow-hidden"><img src="{image}" alt="{image_alt}" class="h-full w-full object-cover" loading="lazy" width="800" height="600" /><span class="absolute left-3 top-3 bg-midnight/85 px-2.5 py-1 font-sans text-[9px] uppercase tracking-[0.18em] text-champagne">{configuration}</span></div>
  <div class="p-5">
    <div class="flex items-start justify-between gap-3"><div><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-champagne">{tower_name} · Floor {floor}</p><h2 class="mt-1 font-display text-3xl text-ivory">{id}</h2></div>{badge}</div>
    <dl class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
      <div><dt class="font-sans uppercase tracking-[0.14em] text-ivory/40">Carpet</dt><dd class="text-ivory/80">{carpet}</dd></div>
      <div><dt class="font-sans uppercase tracking-[0.14em] text-ivory/40">Built-up</dt><dd class="text-ivory/80">{built}</dd></div>
      <div><dt class="font-sans uppercase tracking-[0.14em] text-ivory/40">Facing</dt><dd class="text-ivory/80">{facing}</dd></div>
      <div><dt class="font-sans uppercase tracking-[0.14em] text-ivory/40">Bedrooms</dt><dd class="text-ivory/80">{bedrooms} · {bathrooms} bath</dd></div>
    </dl>
    <p class="mt-4 font-display text-3xl text-ivory">{price}</p>
    <p class="font-sans text-[10px] uppercase tracking-[0.16em] text-ivory/40">{crore} · all-inclusive demonstration price</p>
    <div class="mt-4 flex flex-wrap gap-2">
      {visit_action}
      <a href="/floor-plans?plan={plan_id}" class="inline-flex h-11 items-center border border-white/25 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory">Floor plan</a>
      <a href="/virtual-tour?plan={plan_id}" class="inline-flex h-11 items-center border border-white/25 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory">Virtual tour</a>
    </div>
    <p class="mt-4 font-sans text-[10px] uppercase tracking-[0.16em] text-ivory/40">{plan_name}</p>
    <ul class="mt-2">{rooms}</ul>
    <div class="mt-4 flex flex-wrap gap-2">{links}</div>
    <p class="mt-4 text-[9px] leading-4 uppercase tracking-[0.14em] text-ivory/30">Fictional residence · demonstration inventory · not an offer</p>
  </div>
</div>"##,
        id = escape(&unit.id),
        image = escape(unit.interior_image.0),
        image_alt = escape(unit.interior_image.1),
        configuration = escape(unit.configuration),
        tower_name = escape(unit.tower().name),
        floor = unit.floor_number,
        badge = availability_badge(&status),
        carpet = escape(&format_area(f64::from(unit.carpet_area_sqft))),
        built = escape(&format_area(f64::from(unit.built_up_area_sqft))),
        facing = escape(unit.facing),
        bedrooms = unit.bedrooms,
        bathrooms = unit.bathrooms,
        price = escape(&format_inr(unit.price_inr as f64)),
        crore = escape(&format_crore(unit.price_inr as f64)),
        visit_action = visit_action,
        plan_id = escape(plan_id),
        plan_name = escape(plan.s("name")),
        rooms = rooms,
        links = links,
    )
}

/// Page data handed to the 3D widget.
#[must_use]
pub fn page_data(ctx: &Ctx<'_>) -> elevora_core::json::Value {
    let selection = explorer::parse_selection(&ctx.raw_query);
    let units = inventory::with_overrides(&ctx.overlay.unit_status_overrides());
    elevora_core::json::Value::obj(vec![
        ("selection", selection.to_value()),
        (
            // Lean payload: the widget only needs geometry, status and price.
            "units",
            elevora_core::json::Value::Arr(
                units
                    .iter()
                    .map(|unit| {
                        elevora_core::json::Value::obj(vec![
                            ("id", elevora_core::json::Value::str(&unit.id)),
                            ("tower", elevora_core::json::Value::str(unit.tower_code)),
                            (
                                "floor",
                                elevora_core::json::Value::int(i64::from(unit.floor_number)),
                            ),
                            (
                                "sequence",
                                elevora_core::json::Value::int(i64::from(unit.sequence)),
                            ),
                            (
                                "configuration",
                                elevora_core::json::Value::str(unit.configuration),
                            ),
                            (
                                "priceInr",
                                elevora_core::json::Value::num(unit.price_inr as f64),
                            ),
                            (
                                "status",
                                elevora_core::json::Value::str(unit.status.as_str()),
                            ),
                        ])
                    })
                    .collect(),
            ),
        ),
    ])
}
