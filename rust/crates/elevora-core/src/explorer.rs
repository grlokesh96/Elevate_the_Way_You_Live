//! Shared 3D explorer selection state.
//!
//! Port of `src/lib/explorer-selection.ts`: the URL is the source of truth, so
//! a shared link restores the same tower, floor, apartment and isolated floor
//! on direct load and reload.

use crate::inventory::{self, INVENTORY_FLOOR_COUNT, InventoryUnit};
use crate::query::Query;

pub const CAMERA_VIEWS: [(&str, &str); 5] = [
    ("perspective", "Perspective"),
    ("aerial", "Aerial view"),
    ("front", "Front view"),
    ("side", "Side view"),
    ("top", "Top view"),
];

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Selection {
    pub tower: String,
    pub floor: u32,
    pub unit_id: Option<String>,
    pub isolated_floor: Option<u32>,
}

impl Default for Selection {
    fn default() -> Self {
        Self {
            tower: "A".to_string(),
            floor: 12,
            unit_id: None,
            isolated_floor: None,
        }
    }
}

impl Selection {
    /// Compact JSON payload shared with the hydration bundle.
    #[must_use]
    pub fn to_value(&self) -> crate::json::Value {
        use crate::json::Value;
        Value::obj(vec![
            ("tower", Value::str(&self.tower)),
            ("floor", Value::int(i64::from(self.floor))),
            (
                "unit",
                self.unit_id.as_ref().map_or(Value::Null, Value::str),
            ),
            (
                "isolatedFloor",
                self.isolated_floor
                    .map_or(Value::Null, |floor| Value::int(i64::from(floor))),
            ),
        ])
    }
}

#[must_use]
pub fn parse_floor_param(value: Option<&str>) -> Option<u32> {
    let value = value?;
    if value.is_empty() || !value.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }
    let floor = value.parse::<u32>().ok()?;
    (1..=INVENTORY_FLOOR_COUNT)
        .contains(&floor)
        .then_some(floor)
}

/// Parses a selection, preferring an explicit `unit` parameter.
#[must_use]
pub fn parse_selection(query: &str) -> Selection {
    let query = Query::parse(query);
    let isolated_floor = parse_floor_param(query.get("isolate"));

    if let Some(unit) = query
        .get("unit")
        .and_then(|id| inventory::generate().into_iter().find(|unit| unit.id == id))
    {
        return Selection {
            tower: unit.tower_code.to_string(),
            floor: unit.floor_number,
            unit_id: Some(unit.id),
            isolated_floor,
        };
    }

    let tower = query
        .get("tower")
        .map(str::to_uppercase)
        .filter(|value| inventory::INVENTORY_TOWER_CODES.contains(&value.as_str()))
        .unwrap_or_else(|| "A".to_string());
    let floor = parse_floor_param(query.get("floor")).unwrap_or(12);

    Selection {
        tower,
        floor: floor.clamp(1, INVENTORY_FLOOR_COUNT),
        unit_id: None,
        isolated_floor,
    }
}

/// Canonical query string for a selection.
#[must_use]
pub fn to_query(selection: &Selection) -> String {
    let mut pairs: Vec<(&str, String)> = vec![
        ("tower", selection.tower.clone()),
        ("floor", selection.floor.to_string()),
    ];
    if let Some(unit_id) = &selection.unit_id {
        pairs.push(("unit", unit_id.clone()));
    }
    if let Some(floor) = selection.isolated_floor {
        pairs.push(("isolate", floor.to_string()));
    }
    crate::query::serialize(&pairs)
}

#[must_use]
pub fn build_url(pathname: &str, selection: &Selection) -> String {
    let query = to_query(selection);
    if query.is_empty() {
        pathname.to_string()
    } else {
        format!("{pathname}?{query}")
    }
}

#[must_use]
pub fn label(selection: &Selection) -> String {
    let mut label = format!("Tower {} · Floor {}", selection.tower, selection.floor);
    if let Some(unit_id) = &selection.unit_id {
        label.push_str(" · ");
        label.push_str(unit_id);
    }
    if let Some(floor) = selection.isolated_floor {
        label.push_str(&format!(" · Floor {floor} isolated"));
    }
    label
}

#[must_use]
pub fn is_unit_highlighted(unit_id: &str, selection: &Selection) -> bool {
    selection.unit_id.as_deref() == Some(unit_id)
}

#[must_use]
pub fn is_floor_visible(tower: &str, floor: u32, selection: &Selection) -> bool {
    match selection.isolated_floor {
        Some(isolated) => selection.tower == tower && isolated == floor,
        None => true,
    }
}

/// Selection after choosing a unit from the scene or the accessible list.
#[must_use]
pub fn select_unit(unit: &InventoryUnit) -> Selection {
    Selection {
        tower: unit.tower_code.to_string(),
        floor: unit.floor_number,
        unit_id: Some(unit.id.clone()),
        isolated_floor: None,
    }
}

/// Selection after choosing a tower (keeps the current floor).
#[must_use]
pub fn select_tower(selection: &Selection, tower: &str) -> Selection {
    Selection {
        tower: tower.to_string(),
        floor: selection.floor.clamp(1, INVENTORY_FLOOR_COUNT),
        unit_id: None,
        isolated_floor: None,
    }
}

/// Selection after choosing a floor within a tower.
#[must_use]
pub fn select_floor(tower: &str, floor: u32) -> Selection {
    Selection {
        tower: tower.to_string(),
        floor: floor.clamp(1, INVENTORY_FLOOR_COUNT),
        unit_id: None,
        isolated_floor: None,
    }
}

#[cfg(test)]
mod tests {
    use super::{
        Selection, build_url, is_floor_visible, is_unit_highlighted, label, parse_selection,
        select_floor, select_unit, to_query,
    };
    use crate::inventory;
    use crate::json;

    const FIXTURE: &str = include_str!("../../../fixtures/explorer.json");

    #[test]
    fn parses_the_reference_query_cases() {
        let fixture = json::parse(FIXTURE).expect("explorer fixture parses");
        for case in fixture.list("cases") {
            let selection = parse_selection(case.s("query"));
            let expected = case.get("selection").expect("selection");
            assert_eq!(
                selection.tower,
                expected.s("tower"),
                "tower {}",
                case.s("query")
            );
            assert_eq!(
                selection.floor,
                expected.i("floor") as u32,
                "floor {}",
                case.s("query")
            );
            assert_eq!(
                selection.unit_id.as_deref(),
                expected.get("unitId").and_then(json::Value::as_str),
                "unit {}",
                case.s("query")
            );
            assert_eq!(
                selection.isolated_floor.map(|floor| floor as i64),
                expected.get("isolatedFloor").and_then(json::Value::as_i64),
                "isolate {}",
                case.s("query")
            );
            assert_eq!(label(&selection), case.s("label"));
            assert_eq!(build_url("/explore-3d", &selection), case.s("url"));
        }
    }

    #[test]
    fn deep_links_restore_the_acceptance_unit() {
        let selection = parse_selection("tower=A&floor=12&unit=A-12-03");
        assert_eq!(selection.tower, "A");
        assert_eq!(selection.floor, 12);
        assert_eq!(selection.unit_id.as_deref(), Some("A-12-03"));
        assert!(is_unit_highlighted("A-12-03", &selection));
        assert!(!is_unit_highlighted("A-12-02", &selection));
        assert_eq!(to_query(&selection), "tower=A&floor=12&unit=A-12-03");
    }

    #[test]
    fn defaults_and_clamping_follow_the_reference() {
        assert_eq!(parse_selection(""), Selection::default());
        let clamped = parse_selection("tower=b&floor=99");
        assert_eq!(clamped.tower, "B");
        assert_eq!(clamped.floor, 12, "invalid floor falls back to the default");
        let isolated = parse_selection("unit=B-01-01&isolate=3");
        assert_eq!(isolated.tower, "B");
        assert_eq!(isolated.floor, 1);
        assert_eq!(isolated.isolated_floor, Some(3));
        assert!(is_floor_visible("B", 3, &isolated));
        assert!(!is_floor_visible("B", 4, &isolated));
        assert!(!is_floor_visible("A", 3, &isolated));
    }

    #[test]
    fn selection_helpers_track_tower_floor_and_unit() {
        let units = inventory::generate();
        let unit = inventory::find(&units, "C-20-04").expect("unit");
        let selection = select_unit(unit);
        assert_eq!(label(&selection), "Tower C · Floor 20 · C-20-04");
        let floor = select_floor("B", 7);
        assert_eq!(floor.unit_id, None);
        assert_eq!(floor.floor, 7);
        assert_eq!(
            build_url("/explore-3d", &floor),
            "/explore-3d?tower=B&floor=7"
        );
    }
}
