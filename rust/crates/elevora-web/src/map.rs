//! Server-rendered schematic map.
//!
//! The TypeScript reference renders MapLibre with a schematic fallback. The
//! Rust rebuild inverts the default: a dependency-free, always-available SVG
//! map is rendered server-side (works with WebGL disabled, offline and without
//! tiles), and the optional MapLibre adapter enhances the same container when
//! tiles are reachable. Markers link to the same destinations in both modes.

use elevora_core::json::Value;

use crate::html::escape;

const MIN_LAT: f64 = 17.20;
const MAX_LAT: f64 = 17.50;
const MIN_LNG: f64 = 78.28;
const MAX_LNG: f64 = 78.46;

fn project(lat: f64, lng: f64) -> (f64, f64) {
    let x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)).clamp(0.0, 1.0) * 100.0;
    let y = (1.0 - (lat - MIN_LAT) / (MAX_LAT - MIN_LAT)).clamp(0.0, 1.0) * 100.0;
    (x, y)
}

/// Renders an accessible schematic map of fictional Hyderabad places.
#[must_use]
pub fn schematic(places: &[Value]) -> String {
    let mut markers = String::new();
    for place in places {
        let Some(coordinates) = place.get("coordinates") else {
            continue;
        };
        let (x, y) = project(coordinates.n("lat"), coordinates.n("lng"));
        markers.push_str(&format!(
            r##"<a href="#location" class="absolute -translate-x-1/2 -translate-y-1/2" style="left:{x:.2}%;top:{y:.2}%" aria-label="{name}, {category}, {time} from Elevora"><span class="block h-3 w-3 rounded-full border-2 border-midnight bg-champagne shadow-[0_2px_10px_rgba(0,0,0,0.35)] transition-transform hover:scale-125"></span></a>"##,
            x = x,
            y = y,
            name = escape(place.s("name")),
            category = escape(place.s("category")),
            time = escape(place.s("travelTime")),
        ));
    }
    let mut list = String::new();
    for place in places {
        list.push_str(&format!(
            r##"<li>{name} — <span class="text-charcoal/60">{category} · {time}</span></li>"##,
            name = escape(place.s("name")),
            category = escape(place.s("category")),
            time = escape(place.s("travelTime")),
        ));
    }

    format!(
        r##"<div class="relative aspect-[16/10] w-full overflow-hidden bg-[#eae4d8]">
  <svg aria-hidden="true" viewBox="0 0 100 62" preserveAspectRatio="none" class="absolute inset-0 h-full w-full">
    <rect width="100" height="62" fill="#efe9dd" />
    <path d="M8 46 C 30 40, 42 30, 58 24 S 88 12, 96 8" stroke="#c8a96b" stroke-width="1.1" fill="none" />
    <path d="M0 20 L 100 26" stroke="#0b0b0b" stroke-opacity="0.12" stroke-width="0.6" />
    <path d="M22 0 L 26 62" stroke="#0b0b0b" stroke-opacity="0.12" stroke-width="0.6" />
    <path d="M64 0 L 60 62" stroke="#0b0b0b" stroke-opacity="0.12" stroke-width="0.6" />
    <circle cx="50" cy="31" r="20" fill="#0b0b0b" fill-opacity="0.04" />
  </svg>
  <div class="absolute inset-0">{markers}</div>
  <p class="absolute bottom-3 left-3 bg-midnight/85 px-3 py-2 font-sans text-[9px] uppercase tracking-[0.2em] text-champagne">Schematic map · fictional places</p>
</div>
<details class="mt-4">
  <summary class="cursor-pointer font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal/60">Accessible place list</summary>
  <ul class="mt-3 space-y-1 text-xs leading-6 text-midnight">{list}</ul>
</details>"##,
    )
}

/// Renders a compact map for a single property detail page.
#[must_use]
pub fn property_map(lat: f64, lng: f64, label: &str) -> String {
    let (x, y) = project(lat, lng);
    format!(
        r##"<div class="relative aspect-[16/9] w-full overflow-hidden bg-[#eae4d8]">
  <svg aria-hidden="true" viewBox="0 0 100 56" preserveAspectRatio="none" class="absolute inset-0 h-full w-full"><rect width="100" height="56" fill="#efe9dd" /><path d="M4 42 C 28 34, 46 28, 62 20 S 88 12, 98 8" stroke="#c8a96b" stroke-width="1" fill="none" /><path d="M0 18 L 100 24" stroke="#0b0b0b" stroke-opacity="0.12" stroke-width="0.5" /></svg>
  <span class="absolute block h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-midnight bg-champagne" style="left:{x:.2}%;top:{y:.2}%" role="img" aria-label="{label} approximate demonstration position"></span>
  <p class="absolute bottom-3 left-3 bg-midnight/85 px-3 py-2 font-sans text-[9px] uppercase tracking-[0.2em] text-champagne">Schematic location · fictional coordinates</p>
</div>"##,
        x = x,
        y = y,
        label = escape(label),
    )
}

#[cfg(test)]
mod tests {
    use super::project;

    #[test]
    fn projects_coordinates_into_percentage_space() {
        let (x, y) = project(17.44, 78.34);
        assert!((0.0..=100.0).contains(&x));
        assert!((0.0..=100.0).contains(&y));
        // North-east corner maps to the top-right.
        let (x, y) = project(17.5, 78.46);
        assert!(x > 99.0 && y < 1.0);
    }
}
