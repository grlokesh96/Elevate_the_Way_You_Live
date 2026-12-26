//! `/floor-plans` — six dimensioned plans with a server-rendered SVG.

use elevora_core::catalog::{
    self, catalog, room_area_sqft, room_dimension_label, tour_room_features, tour_room_label,
};
use elevora_core::json::Value;
use elevora_core::money::format_area;

use crate::context::{Ctx, Page};
use crate::html::{classes, escape};
use crate::ui::{breadcrumbs, container, eyebrow, section_heading};

/// `/floor-plans`
#[must_use]
pub fn page(ctx: &Ctx<'_>) -> Page {
    let catalog = catalog();
    let requested = ctx.query.value("plan", "");
    let plan = catalog
        .floor_plan(&requested)
        .or_else(|| catalog.floor_plan("3bhk-signature"))
        .or_else(|| catalog.floor_plans().first())
        .cloned()
        .unwrap_or(Value::Null);
    let plan_id = plan.s("id");
    let active_level = ctx
        .query
        .value("level", "0")
        .parse::<i64>()
        .unwrap_or(0)
        .clamp(0, plan.i("levels").clamp(1, 2) - 1);

    let tabs = catalog
        .floor_plans()
        .iter()
        .map(|candidate| {
            let id = candidate.s("id");
            let active = id == plan_id;
            format!(
                r##"<a href="/floor-plans?plan={id}" class="{classes}"{current}><span class="block font-sans text-[9px] uppercase tracking-[0.18em] opacity-60">{configuration}</span><span class="mt-1 block font-display text-lg leading-tight">{name}</span></a>"##,
                id = escape(id),
                classes = classes(&[
                    "min-w-[9.5rem] flex-1 border px-4 py-3 transition-colors",
                    if active {
                        "border-midnight bg-midnight text-ivory"
                    } else {
                        "border-midnight/15 bg-white text-midnight hover:border-midnight/40"
                    }
                ]),
                current = if active { " aria-current=\"page\"" } else { "" },
                configuration = escape(candidate.s("configuration")),
                name = escape(candidate.s("name")),
            )
        })
        .collect::<String>();

    let rooms = plan
        .get("rooms")
        .and_then(Value::as_arr)
        .map_or_else(Vec::new, |rooms| rooms.iter().collect());
    let level_rooms = rooms
        .iter()
        .filter(|room| room.i("level") == active_level)
        .collect::<Vec<_>>();

    let level_tabs = if plan.i("levels") > 1 {
        (0..plan.i("levels"))
            .map(|level| {
                let active = level == active_level;
                format!(
                    r##"<a href="/floor-plans?plan={plan_id}&amp;level={level}" class="{classes}"{current}>Level {level_label}</a>"##,
                    plan_id = escape(plan_id),
                    level = level,
                    level_label = if level == 0 { "0 · Ground" } else { "1 · Upper" },
                    classes = classes(&[
                        "inline-flex h-9 items-center px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em]",
                        if active {
                            "bg-midnight text-ivory"
                        } else {
                            "border border-midnight/20 text-midnight"
                        }
                    ]),
                    current = if active { " aria-current=\"page\"" } else { "" },
                )
            })
            .collect::<String>()
    } else {
        String::new()
    };

    let width = plan.n("width").max(1.0);
    let depth = plan.n("depth").max(1.0);
    let view_w = width + 4.0;
    let view_h = depth + 4.0;

    let mut svg = format!(
        r##"<svg viewBox="{x0} {y0} {w} {h}" class="h-auto w-full" role="img" aria-labelledby="plan-title plan-desc">
  <title id="plan-title">{name} · {configuration} · level {level}</title>
  <desc id="plan-desc">Dimensioned plan with {room_count} rooms, carpet area {carpet}.</desc>
  <rect x="{x0}" y="{y0}" width="{w}" height="{h}" fill="#f8f5ef" />"##,
        x0 = -2.0,
        y0 = -2.0,
        w = view_w,
        h = view_h,
        name = escape(plan.s("name")),
        configuration = escape(plan.s("configuration")),
        level = active_level,
        room_count = level_rooms.len(),
        carpet = escape(&format_area(plan.n("carpetAreaSqft"))),
    );

    for room in &level_rooms {
        let rect = room.get("rect");
        let (x, z, rect_w, rect_d) = rect.map_or((0.0, 0.0, 1.0, 1.0), |rect| {
            (rect.n("x"), rect.n("z"), rect.n("width"), rect.n("depth"))
        });
        let fill = match room.s("type") {
            "living" => "#e7dcc4",
            "kitchen" => "#e9e4d8",
            "bathroom" => "#dfe5e4",
            "balcony" | "terrace" | "pool-terrace" => "#e3e8dc",
            "stair" => "#d9d3c6",
            _ => "#eee9de",
        };
        let label = tour_room_label(room);
        let area = room_area_sqft(room);
        svg.push_str(&format!(
            r##"
  <g data-room="{id}" tabindex="0" role="button" aria-label="{label}, {dimensions}, {area} square feet" class="cursor-pointer">
    <rect x="{x}" y="{z}" width="{w}" height="{d}" fill="{fill}" stroke="#0b0b0b" stroke-opacity="0.55" stroke-width="0.12" />
    <text x="{cx}" y="{cy}" text-anchor="middle" font-family="Inter, sans-serif" font-size="{fs}" fill="#0b0b0b" fill-opacity="0.8">{label}</text>
    <text x="{cx}" y="{cy2}" text-anchor="middle" font-family="Inter, sans-serif" font-size="{fs2}" fill="#0b0b0b" fill-opacity="0.45">{dimensions}</text>
  </g>"##,
            id = escape(room.s("id")),
            label = escape(&label),
            dimensions = escape(&room_dimension_label(room)),
            area = crate::cards::number_label(area),
            x = x,
            z = z,
            w = rect_w,
            d = rect_d,
            cx = x + rect_w / 2.0,
            cy = z + rect_d / 2.0 - 0.35,
            cy2 = z + rect_d / 2.0 + 0.9,
            fs = (rect_w.min(rect_d) / 6.0).clamp(0.55, 1.25),
            fs2 = (rect_w.min(rect_d) / 9.0).clamp(0.4, 0.85),
        ));
    }

    if let Some(windows) = plan.get("windows").and_then(Value::as_arr) {
        for window in windows
            .iter()
            .filter(|window| window.i("level") == active_level)
        {
            let (x, z, w) = (window.n("x"), window.n("z"), window.n("width"));
            svg.push_str(&if window.s("orientation") == "horizontal" {
                format!(
                    r##"<line x1="{x}" y1="{z}" x2="{x2}" y2="{z}" stroke="#c8a96b" stroke-width="0.34" stroke-linecap="round" />"##,
                    x = x,
                    z = z,
                    x2 = x + w
                )
            } else {
                format!(
                    r##"<line x1="{x}" y1="{z}" x2="{x}" y2="{z2}" stroke="#c8a96b" stroke-width="0.34" stroke-linecap="round" />"##,
                    x = x,
                    z = z,
                    z2 = z + w
                )
            });
        }
    }
    svg.push_str("</svg>");

    let room_rows = level_rooms
        .iter()
        .map(|room| {
            let features = tour_room_features(room)
                .iter()
                .map(|feature| {
                    format!(
                        r##"<li class="text-[11px] leading-5 text-charcoal/55">{}</li>"##,
                        escape(feature)
                    )
                })
                .collect::<String>();
            format!(
                r##"<tr class="border-b border-midnight/10 align-top"><th scope="row" class="py-2.5 pr-4 text-left text-sm font-normal text-midnight">{label}</th><td class="py-2.5 pr-4 font-sans text-[11px] text-charcoal/70">{dimensions}</td><td class="py-2.5 pr-4 font-sans text-[11px] text-charcoal/70">{area}</td><td class="py-2.5"><ul>{features}</ul></td></tr>"##,
                label = escape(&tour_room_label(room)),
                dimensions = escape(&room_dimension_label(room)),
                area = escape(&format_area(room_area_sqft(room))),
                features = features,
            )
        })
        .collect::<String>();

    let related_listings = catalog
        .listings()
        .iter()
        .map(catalog::Listing::new)
        .filter(|listing| catalog.floor_plan_for_listing(*listing).s("id") == plan_id)
        .take(3)
        .map(|listing| {
            format!(
                r##"<li class="border-b border-midnight/10 py-2 text-sm"><a class="text-midnight underline decoration-champagne underline-offset-4" href="{path}">{title}</a> <span class="font-sans text-[10px] uppercase tracking-[0.14em] text-stone">{locality}</span></li>"##,
                path = escape(&listing.path()),
                title = escape(listing.title()),
                locality = escape(listing.location().locality()),
            )
        })
        .collect::<String>();

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">
  {header}
</section>
<section class="bg-ivory py-14 sm:py-20">
  {content}
</section>
</main>"##,
        header = container(
            &format!(
                r##"{crumbs}
<div class="mt-6 grid gap-8 lg:grid-cols-12 lg:items-end">
  <div class="lg:col-span-7">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.98]">Space, seen from every angle.</h1><p class="mt-5 max-w-2xl text-sm leading-7 text-ivory/60">Dimensioned layouts for the demonstration collection — rooms, areas, doors and windows — rendered as vector plan drawings. Choose a plan, then open the interactive tour to walk the same geometry.</p></div>
  <div class="lg:col-span-5"><div class="flex flex-wrap gap-2">{level_tabs}</div></div>
</div>"##,
                crumbs = breadcrumbs(&[("Home", "/"), ("Floor plans", "")]),
                eyebrow = eyebrow("Elevora · Plans & dimensions", "text-champagne"),
                level_tabs = level_tabs,
            ),
            "",
        ),
        content = container(
            &format!(
                r##"<div class="flex flex-wrap gap-3">{tabs}</div>
<div class="mt-8 grid gap-10 lg:grid-cols-12">
  <div class="lg:col-span-8">
    <div class="border border-midnight/12 bg-white p-4" data-plan-id="{plan_id}" data-plan-level="{level}">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>{heading}</div>
        <p class="font-sans text-[10px] uppercase tracking-[0.16em] text-stone">{carpet} carpet · {built} built-up</p>
      </div>
      <div data-plan-svg>{svg}</div>
      <div class="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
        <p class="font-sans text-[9px] uppercase tracking-[0.16em] text-stone">Gold lines mark windows · hover, focus or click a room</p>
        <div class="flex gap-2">
          <a href="/virtual-tour?plan={plan_id}" class="inline-flex h-10 items-center bg-midnight px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory">Open virtual tour</a>
          <button type="button" data-print-plan class="inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">Print</button>
        </div>
      </div>
    </div>
    <div class="mt-6 overflow-x-auto">
      <table class="w-full border-collapse text-left">
        <caption class="sr-only">Room schedule for {plan_name}, level {level}</caption>
        <thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-4 font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Room</th><th scope="col" class="py-2 pr-4 font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Dimensions</th><th scope="col" class="py-2 pr-4 font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Area</th><th scope="col" class="py-2 font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Features</th></tr></thead>
        <tbody>{room_rows}</tbody>
      </table>
    </div>
  </div>
  <aside class="lg:col-span-4">
    <div class="space-y-6">
      <div class="border border-midnight/12 bg-white p-6">
        <h2 class="font-display text-2xl">{plan_name}</h2>
        <p class="mt-3 text-sm leading-7 text-charcoal/70">{description}</p>
        <dl class="mt-4 space-y-2 text-sm">
          <div class="flex justify-between gap-3 border-b border-midnight/10 py-1.5"><dt class="text-charcoal/55">Configuration</dt><dd>{configuration}</dd></div>
          <div class="flex justify-between gap-3 border-b border-midnight/10 py-1.5"><dt class="text-charcoal/55">Bedrooms</dt><dd>{bedrooms}</dd></div>
          <div class="flex justify-between gap-3 border-b border-midnight/10 py-1.5"><dt class="text-charcoal/55">Bathrooms</dt><dd>{bathrooms}</dd></div>
          <div class="flex justify-between gap-3 border-b border-midnight/10 py-1.5"><dt class="text-charcoal/55">Footprint</dt><dd>{footprint}</dd></div>
          <div class="flex justify-between gap-3 py-1.5"><dt class="text-charcoal/55">Levels</dt><dd>{levels}</dd></div>
        </dl>
      </div>
      <div class="border border-midnight/12 bg-white p-6">
        <h2 class="font-display text-2xl">Listings on this plan</h2>
        <ul class="mt-3">{related_listings}</ul>
        <a href="/properties" class="mt-4 inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">Browse catalogue</a>
      </div>
      <div class="border border-champagne/40 bg-champagne/10 p-6">
        <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-midnight">Accessibility</p>
        <p class="mt-2 text-sm leading-7 text-charcoal/75">The plan is an SVG with a labelled room schedule, so screen readers and keyboard users get the same dimensions as pointer users. No WebGL is required.</p>
      </div>
    </div>
  </aside>
</div>"##,
                tabs = tabs,
                plan_id = escape(plan_id),
                level = active_level,
                heading = section_heading(None, plan.s("name"), None, false),
                carpet = escape(&format_area(plan.n("carpetAreaSqft"))),
                built = escape(&format_area(plan.n("builtUpAreaSqft"))),
                svg = svg,
                plan_name = escape(plan.s("name")),
                room_rows = room_rows,
                description = escape(plan.s("description")),
                configuration = escape(plan.s("configuration")),
                bedrooms = plan.i("bedrooms"),
                bathrooms = plan.i("bathrooms"),
                footprint = escape(&format!(
                    "{} × {}",
                    crate::cards::number_label(plan.n("width")),
                    crate::cards::number_label(plan.n("depth"))
                )),
                levels = plan.i("levels"),
                related_listings = related_listings,
            ),
            "",
        ),
    );

    Page::new(
        format!("{} floor plan", plan.s("name")),
        format!(
            "Dimensioned {} layout with room schedule, areas and accessible SVG plan.",
            plan.s("configuration")
        ),
        body,
    )
    .with_canonical(&format!("/floor-plans?plan={plan_id}"))
}

/// Plan ids used by the sitemap.
#[must_use]
pub fn ids() -> Vec<String> {
    catalog()
        .floor_plans()
        .iter()
        .map(|plan| plan.s("id").to_string())
        .collect()
}
