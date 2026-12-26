//! `/virtual-tour` — room-by-room walkthrough with a live customisation estimate.
//!
//! The reference renders rooms in a react-three-fiber scene. Here the server
//! renders the room sequence, hotspots, features and estimate; the optional 3D
//! widget only enhances the same data. Preferences round-trip through the URL so
//! a shared link reproduces the scene.

use elevora_core::catalog::{
    TourPreferences, catalog, customization_disclaimer, customization_estimate, room_area_sqft,
    room_dimension_label, tour_connections, tour_room_features, tour_room_label, tour_room_order,
};
use elevora_core::json::Value;
use elevora_core::money::{format_area, format_inr};

use crate::context::{Ctx, Page};
use crate::html::{classes, escape};
use crate::ui::{breadcrumbs, container, eyebrow};

/// `/virtual-tour`
#[must_use]
pub fn page(ctx: &Ctx<'_>) -> Page {
    let catalog = catalog();
    let requested_plan = ctx.query.value("plan", "");
    let plan = catalog
        .floor_plan(&requested_plan)
        .or_else(|| catalog.floor_plan("3bhk-signature"))
        .or_else(|| catalog.floor_plans().first())
        .cloned()
        .unwrap_or(Value::Null);
    let plan_id = plan.s("id");
    let preferences = {
        let pick = |group: &str, key: &str, fallback: &'static str| {
            let candidate = ctx.query.value(key, fallback);
            let known = catalog
                .labels()
                .get("tour")
                .and_then(|tour| tour.get(group))
                .and_then(|options| options.get(&candidate))
                .is_some();
            if known {
                candidate
            } else {
                fallback.to_string()
            }
        };
        TourPreferences {
            wall: pick("wallColors", "wall", "ivory"),
            flooring: pick("flooring", "flooring", "italian-marble"),
            furniture: pick("furniture", "furniture", "modern"),
            lighting: pick("lighting", "lighting", "morning"),
        }
    };

    let rooms = plan
        .get("rooms")
        .and_then(Value::as_arr)
        .map_or_else(Vec::new, |rooms| rooms.iter().collect());
    let order = tour_room_order(&plan);
    let ordered: Vec<&Value> = order
        .iter()
        .filter_map(|id| rooms.iter().copied().find(|room| room.s("id") == id))
        .collect();
    let requested_room = ctx.query.value("room", "");
    let index = ordered
        .iter()
        .position(|room| room.s("id") == requested_room)
        .unwrap_or(0);
    let current = ordered.get(index).copied();
    let room_id = current.map_or("", |room| room.s("id"));
    let previous = ordered
        .get((index + ordered.len() - 1) % ordered.len().max(1))
        .copied();
    let next = ordered.get((index + 1) % ordered.len().max(1)).copied();

    let plan_tabs = catalog
        .floor_plans()
        .iter()
        .map(|candidate| {
            let id = candidate.s("id");
            let active = id == plan_id;
            format!(
                r##"<a href="/virtual-tour?plan={id}" class="{classes}"{current}>{name}</a>"##,
                id = escape(id),
                classes = classes(&[
                    "min-w-[9rem] flex-1 border px-3 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                    if active {
                        "border-champagne bg-champagne text-midnight"
                    } else {
                        "border-white/20 text-ivory/70 hover:border-white/40"
                    }
                ]),
                current = if active { " aria-current=\"page\"" } else { "" },
                name = escape(candidate.s("name")),
            )
        })
        .collect::<String>();

    let room_chips = ordered
        .iter()
        .enumerate()
        .map(|(room_index, room)| {
            let active = room_index == index;
            format!(
                r##"<a href="{href}" class="{classes}"{current}><span class="mr-2 font-sans text-[9px] opacity-60">{number}</span>{label}</a>"##,
                href = escape(&tour_url(plan_id, room.s("id"), ctx)),
                classes = classes(&[
                    "flex items-center justify-between gap-2 border px-3 py-2 text-left text-xs transition-colors",
                    if active {
                        "border-champagne bg-champagne/10 text-midnight"
                    } else {
                        "border-midnight/12 bg-white text-charcoal/70 hover:border-midnight/30"
                    }
                ]),
                current = if active { " aria-current=\"step\"" } else { "" },
                number = room_index + 1,
                label = escape(&tour_room_label(room)),
            )
        })
        .collect::<String>();

    let hotspots = current.map_or_else(String::new, |room| {
        let mut rooms = tour_connections(&plan, room.s("id"))
            .iter()
            .filter_map(|id| ordered.iter().find(|candidate| candidate.s("id") == id).copied())
            .map(|target| {
                format!(
                    r##"<a href="{href}" class="inline-flex h-9 items-center border border-midnight/20 px-3 font-sans text-[10px] uppercase tracking-[0.16em] text-midnight hover:border-midnight">{label}</a>"##,
                    href = escape(&tour_url(plan_id, target.s("id"), ctx)),
                    label = escape(&tour_room_label(target)),
                )
            })
            .collect::<Vec<_>>();
        if plan.i("levels") > 1 {
            let upstairs = if room.i("level") == 0 { "Go upstairs" } else { "Go downstairs" };
            let target = ordered
                .iter()
                .find(|candidate| candidate.i("level") != room.i("level"));
            if let Some(target) = target {
                rooms.push(format!(
                    r##"<a href="{href}" class="inline-flex h-9 items-center border border-champagne bg-champagne/20 px-3 font-sans text-[10px] uppercase tracking-[0.16em] text-midnight">{label}</a>"##,
                    href = escape(&tour_url(plan_id, target.s("id"), ctx)),
                    label = upstairs,
                ));
            }
        }
        rooms.join("")
    });

    let current_panel = current.map_or_else(
        || String::from("<p class=\"text-sm text-charcoal/60\">This plan has no rooms.</p>"),
        |room| {
            let features = tour_room_features(room)
                .iter()
                .map(|feature| {
                    format!(
                        r##"<li class="flex items-start gap-2 text-sm leading-7 text-charcoal/70"><span aria-hidden="true" class="mt-2.5 block h-1 w-1 shrink-0 bg-champagne"></span>{}</li>"##,
                        escape(feature)
                    )
                })
                .collect::<String>();
            format!(
                r##"<div data-tour-room="{id}">
  <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Room {number} of {total} · level {level}</p>
  <h2 class="mt-2 font-display text-4xl">{label}</h2>
  <p class="mt-1 font-sans text-[11px] uppercase tracking-[0.16em] text-charcoal/50">{room_name} · {dimensions} · {area}</p>
  <ul class="mt-4">{features}</ul>
  <div class="mt-5 flex flex-wrap items-center gap-2">
    <a href="{prev_href}" rel="prev" class="inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">← {prev_label}</a>
    <a href="{next_href}" rel="next" class="inline-flex h-10 items-center bg-midnight px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory">{next_label} →</a>
  </div>
  <div class="mt-5"><p class="font-sans text-[10px] uppercase tracking-[0.18em] text-stone">Walk through</p><div class="mt-2 flex flex-wrap gap-2">{hotspots}</div></div>
</div>"##,
                id = escape(room.s("id")),
                number = index + 1,
                total = ordered.len(),
                level = room.i("level"),
                label = escape(&tour_room_label(room)),
                room_name = escape(room.s("name")),
                dimensions = escape(&room_dimension_label(room)),
                area = escape(&format_area(room_area_sqft(room))),
                features = features,
                prev_href = escape(&previous.map_or_else(
                    || tour_url(plan_id, "", ctx),
                    |room| tour_url(plan_id, room.s("id"), ctx)
                )),
                prev_label = escape(&previous.map_or_else(String::new, tour_room_label)),
                next_href = escape(&next.map_or_else(
                    || tour_url(plan_id, "", ctx),
                    |room| tour_url(plan_id, room.s("id"), ctx)
                )),
                next_label = escape(&next.map_or_else(String::new, tour_room_label)),
                hotspots = hotspots,
            )
        },
    );

    let tour_labels = catalog.labels().get("tour");
    let wall_options = preference_select(tour_labels, "wallColors", &preferences.wall, true);
    let flooring_options = preference_select(tour_labels, "flooring", &preferences.flooring, false);
    let furniture_options =
        preference_select(tour_labels, "furniture", &preferences.furniture, false);
    let lighting_options = preference_select(tour_labels, "lighting", &preferences.lighting, false);

    let estimate = customization_estimate(&plan, &preferences);
    let estimate_lines = estimate
        .lines
        .iter()
        .map(|line| {
            format!(
                r##"<li class="flex items-start justify-between gap-4 border-b border-midnight/10 py-2.5"><div><p class="text-sm text-midnight">{label}</p><p class="text-[11px] leading-5 text-charcoal/50">{description}</p></div><p class="whitespace-nowrap font-sans text-xs text-midnight">{amount}</p></li>"##,
                label = escape(line.label),
                description = escape(&line.description),
                amount = escape(&format_inr(line.amount_inr as f64)),
            )
        })
        .collect::<String>();

    let swatches = preference_swatches(tour_labels, &preferences, plan_id, room_id, ctx);

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-12 pt-32 text-ivory sm:pt-40">
  {header}
</section>
<section class="bg-ivory py-12 sm:py-16">
  {content}
</section>
</main>"##,
        header = container(
            &format!(
                r##"{crumbs}
<div class="mt-6 grid gap-8 lg:grid-cols-12 lg:items-end">
  <div class="lg:col-span-7">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.98]">Step inside your future home.</h1><p class="mt-5 max-w-2xl text-sm leading-7 text-ivory/60">A room-by-room tour of the same dimensioned geometry used by the floor plans, with fictional finishes, furniture and lighting. Every room, hotspot and preference is also a link.</p></div>
  <div class="lg:col-span-5"><div class="flex flex-wrap gap-2">{plan_tabs}</div></div>
</div>"##,
                crumbs = breadcrumbs(&[
                    ("Home", "/"),
                    ("Floor plans", "/floor-plans"),
                    ("Virtual tour", ""),
                ]),
                eyebrow = eyebrow("Elevora · Virtual tour", "text-champagne"),
                plan_tabs = plan_tabs,
            ),
            "",
        ),
        content = container(
            &format!(
                r##"<div class="grid gap-8 lg:grid-cols-12">
  <div class="lg:col-span-7">
    <div class="relative overflow-hidden border border-midnight/12 bg-charcoal" data-tour-scene data-plan-id="{plan_id}" data-room-id="{room_id}" data-wall="{wall}" data-flooring="{flooring}" data-furniture="{furniture}" data-lighting="{lighting}">
      <div class="relative aspect-[16/10]">
        <img src="/images/residences/penthouse-living.jpg" alt="Fictional living space used as a poster for the {plan_name} tour" class="absolute inset-0 h-full w-full object-cover opacity-80" loading="lazy" width="1200" height="750" />
        <div class="absolute inset-0 grid place-items-center bg-midnight/35 p-6 text-center">
          <div>
            <p class="font-sans text-[10px] uppercase tracking-[0.24em] text-champagne">{plan_name} · {room_label}</p>
            <button type="button" data-tour-start class="mt-4 inline-flex h-11 items-center bg-champagne px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Enter 3D tour</button>
            <p class="mt-3 text-[10px] uppercase tracking-[0.16em] text-ivory/60">Optional WebGL · the room list and hotspot links work without it</p>
          </div>
        </div>
        <div data-tour-status class="absolute left-3 top-3 bg-midnight/80 px-3 py-2 font-sans text-[9px] uppercase tracking-[0.18em] text-ivory/60" aria-live="polite">Static preview</div>
      </div>
    </div>
    <div class="mt-6 grid gap-4 sm:grid-cols-2">
      <div class="border border-midnight/12 bg-white p-5">{current_panel}</div>
      <div class="border border-midnight/12 bg-white p-5">
        <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">All rooms</p>
        <div class="mt-3 grid gap-1.5">{room_chips}</div>
      </div>
    </div>
  </div>
  <aside class="lg:col-span-5">
    <form method="get" action="/virtual-tour" class="space-y-4 border border-midnight/12 bg-white p-6" data-tour-preferences>
      <input type="hidden" name="plan" value="{plan_id}" />
      <input type="hidden" name="room" value="{room_id}" />
      <div><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Customise</p><h2 class="mt-1 font-display text-3xl">Finishes & estimate</h2><p class="mt-2 text-xs leading-6 text-charcoal/55">Illustrative rates on {area} of carpet area. Choices stay in the URL and on this device.</p></div>
      <div class="grid grid-cols-2 gap-3">
        <label class="flex flex-col gap-1.5 font-sans text-[10px] uppercase tracking-[0.16em] text-charcoal/60">Wall<select name="wall" class="h-10 border border-midnight/15 bg-ivory px-2 font-sans text-xs normal-case tracking-normal">{wall_options}</select></label>
        <label class="flex flex-col gap-1.5 font-sans text-[10px] uppercase tracking-[0.16em] text-charcoal/60">Flooring<select name="flooring" class="h-10 border border-midnight/15 bg-ivory px-2 font-sans text-xs normal-case tracking-normal">{flooring_options}</select></label>
        <label class="flex flex-col gap-1.5 font-sans text-[10px] uppercase tracking-[0.16em] text-charcoal/60">Furniture<select name="furniture" class="h-10 border border-midnight/15 bg-ivory px-2 font-sans text-xs normal-case tracking-normal">{furniture_options}</select></label>
        <label class="flex flex-col gap-1.5 font-sans text-[10px] uppercase tracking-[0.16em] text-charcoal/60">Lighting<select name="lighting" class="h-10 border border-midnight/15 bg-ivory px-2 font-sans text-xs normal-case tracking-normal">{lighting_options}</select></label>
      </div>
      <div>{swatches}</div>
      <button type="submit" class="inline-flex h-11 w-full items-center justify-center bg-midnight px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Update estimate</button>
      <div>
        <ul class="mt-2">{estimate_lines}</ul>
        <div class="mt-3 flex items-baseline justify-between gap-3"><p class="font-sans text-[10px] uppercase tracking-[0.18em] text-stone">Illustrative total</p><p class="font-display text-3xl">{total}</p></div>
        <p class="mt-2 text-[10px] leading-5 text-charcoal/50">{disclaimer}</p>
      </div>
      <div class="flex flex-wrap gap-2 border-t border-midnight/10 pt-4">
        <button type="button" data-tour-save class="inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">Save this look</button>
        <button type="button" data-tour-reset class="inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">Reset</button>
      </div>
      <p data-tour-save-status class="min-h-4 text-[10px] uppercase tracking-[0.16em] text-stone" role="status" aria-live="polite"></p>
    </form>
    <div class="mt-4 border border-champagne/40 bg-champagne/10 p-5">
      <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-midnight">Same geometry, three views</p>
      <ul class="mt-2 space-y-1 text-xs leading-6 text-charcoal/70">
        <li><a class="underline decoration-champagne underline-offset-4" href="/floor-plans?plan={plan_id}">Dimensioned floor plan</a></li>
        <li><a class="underline decoration-champagne underline-offset-4" href="/explore-3d?tower=A&amp;floor=12&amp;unit=A-12-03">Sky Gardens tower explorer</a></li>
        <li><a class="underline decoration-champagne underline-offset-4" href="/schedule-visit">Schedule a demonstration visit</a></li>
      </ul>
    </div>
  </aside>
</div>"##,
                plan_id = escape(plan_id),
                room_id = escape(room_id),
                wall = escape(&preferences.wall),
                flooring = escape(&preferences.flooring),
                furniture = escape(&preferences.furniture),
                lighting = escape(&preferences.lighting),
                plan_name = escape(plan.s("name")),
                room_label = escape(&current.map_or_else(|| "Room".to_string(), tour_room_label)),
                current_panel = current_panel,
                room_chips = room_chips,
                area = escape(&format_area(estimate.area_sqft)),
                wall_options = wall_options,
                flooring_options = flooring_options,
                furniture_options = furniture_options,
                lighting_options = lighting_options,
                swatches = swatches,
                estimate_lines = estimate_lines,
                total = escape(&format_inr(estimate.total_inr as f64)),
                disclaimer = escape(&customization_disclaimer()),
            ),
            "",
        ),
    );

    Page::new(
        format!("{} virtual tour", plan.s("name")),
        "Interactive room-by-room tour with hotspots, finishes and an illustrative customisation estimate.",
        body,
    )
    .with_canonical(&format!("/virtual-tour?plan={plan_id}"))
}

/// Page data handed to the 3D tour widget.
#[must_use]
pub fn page_data(ctx: &Ctx<'_>) -> Value {
    let catalog = catalog();
    let requested_plan = ctx.query.value("plan", "");
    let plan = catalog
        .floor_plan(&requested_plan)
        .or_else(|| catalog.floor_plan("3bhk-signature"))
        .or_else(|| catalog.floor_plans().first())
        .cloned()
        .unwrap_or(Value::Null);
    let plan_id = plan.s("id").to_string();
    let order = tour_room_order(&plan);
    let requested_room = ctx.query.value("room", "");
    let room_id = if order.iter().any(|candidate| candidate == &requested_room) {
        requested_room
    } else {
        order.first().cloned().unwrap_or_default()
    };
    let tour_labels = catalog.labels().get("tour").cloned().unwrap_or(Value::Null);
    let connections = order
        .iter()
        .map(|id| {
            (
                id.clone(),
                Value::Arr(
                    tour_connections(&plan, id)
                        .into_iter()
                        .map(Value::str)
                        .collect(),
                ),
            )
        })
        .collect::<Vec<_>>();
    let pick = |group: &str, key: &str, fallback: &'static str| {
        let candidate = ctx.query.value(key, fallback);
        let known = tour_labels
            .get(group)
            .and_then(|options| options.get(&candidate))
            .is_some();
        if known {
            candidate
        } else {
            fallback.to_string()
        }
    };
    let preferences = Value::obj(vec![
        ("wall", Value::str(pick("wallColors", "wall", "ivory"))),
        (
            "flooring",
            Value::str(pick("flooring", "flooring", "italian-marble")),
        ),
        (
            "furniture",
            Value::str(pick("furniture", "furniture", "modern")),
        ),
        (
            "lighting",
            Value::str(pick("lighting", "lighting", "morning")),
        ),
    ]);
    let options = Value::obj(vec![
        (
            "wallColors",
            tour_labels
                .get("wallColors")
                .cloned()
                .unwrap_or(Value::Null),
        ),
        (
            "flooring",
            tour_labels.get("flooring").cloned().unwrap_or(Value::Null),
        ),
        (
            "furniture",
            tour_labels.get("furniture").cloned().unwrap_or(Value::Null),
        ),
        (
            "lighting",
            tour_labels.get("lighting").cloned().unwrap_or(Value::Null),
        ),
    ]);
    let _ = plan_id;
    Value::obj(vec![
        ("plan", plan),
        ("roomId", Value::str(room_id)),
        ("preferences", preferences),
        ("options", options),
        ("connections", Value::Obj(connections)),
    ])
}

fn tour_url(plan_id: &str, room_id: &str, ctx: &Ctx<'_>) -> String {
    let wall = ctx.query.value("wall", "ivory");
    let flooring = ctx.query.value("flooring", "italian-marble");
    let furniture = ctx.query.value("furniture", "modern");
    let lighting = ctx.query.value("lighting", "morning");
    format!(
        "/virtual-tour?plan={plan}&room={room}&wall={wall}&flooring={flooring}&furniture={furniture}&lighting={lighting}",
        plan = escape(plan_id),
        room = escape(room_id),
        wall = escape(&wall),
        flooring = escape(&flooring),
        furniture = escape(&furniture),
        lighting = escape(&lighting),
    )
}

fn preference_select(
    tour: Option<&Value>,
    group: &str,
    selected: &str,
    show_swatch: bool,
) -> String {
    let options = tour
        .and_then(|tour| tour.get(group))
        .and_then(Value::as_obj);
    let mut html = String::new();
    if let Some(options) = options {
        for (id, option) in options {
            let label = option.s("label");
            let swatch = if show_swatch {
                format!(
                    r##"<span aria-hidden="true" class="inline-block h-3 w-3 border border-midnight/20 align-middle" style="background:{color}"></span> "##,
                    color = escape(option.s("value"))
                )
            } else {
                String::new()
            };
            html.push_str(&format!(
                r##"<option value="{id}"{selected}>{swatch}{label}</option>"##,
                id = escape(id),
                selected = if id == selected { " selected" } else { "" },
                swatch = swatch,
                label = escape(label),
            ));
        }
    }
    html
}

fn preference_swatches(
    tour: Option<&Value>,
    preferences: &TourPreferences,
    plan_id: &str,
    room_id: &str,
    ctx: &Ctx<'_>,
) -> String {
    let mut html = String::new();
    if let Some(walls) = tour
        .and_then(|tour| tour.get("wallColors"))
        .and_then(Value::as_obj)
    {
        html.push_str(r##"<div><p class="font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Wall palette</p><div class="mt-1.5 flex gap-1.5">"##);
        for (id, wall) in walls {
            let href = format!(
                "/virtual-tour?plan={plan}&room={room}&wall={id}&flooring={flooring}&furniture={furniture}&lighting={lighting}",
                plan = escape(plan_id),
                room = escape(room_id),
                id = escape(id),
                flooring = escape(&ctx.query.value("flooring", "italian-marble")),
                furniture = escape(&ctx.query.value("furniture", "modern")),
                lighting = escape(&ctx.query.value("lighting", "morning")),
            );
            html.push_str(&format!(
                r##"<a href="{href}" aria-label="Wall finish {label}" title="{label}" class="block h-7 w-7 border {border}" style="background:{color}"{current}></a>"##,
                href = escape(&href),
                label = escape(wall.s("label")),
                border = if *id == preferences.wall { "border-midnight" } else { "border-midnight/20" },
                color = escape(wall.s("value")),
                current = if *id == preferences.wall { " aria-current=\"true\"" } else { "" },
            ));
        }
        html.push_str("</div></div>");
    }
    html
}
