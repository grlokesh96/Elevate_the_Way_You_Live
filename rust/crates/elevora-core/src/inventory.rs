//! Deterministic 240-home Sky Gardens inventory.
//!
//! Port of `src/data/inventory.ts`. Generation is pure and reproducible: the
//! same IDs, prices, areas, facings and availability are produced on every
//! request and in every process, including `A-12-03` (the acceptance unit),
//! which is special-cased as available by the reference implementation.

use std::collections::BTreeMap;

pub const INVENTORY_PROJECT_ID: &str = "project-elevora-sky-gardens";
pub const INVENTORY_PROJECT_SLUG: &str = "elevora-sky-gardens";
pub const INVENTORY_FLOOR_COUNT: u32 = 20;
pub const INVENTORY_UNITS_PER_FLOOR: u32 = 4;
pub const INVENTORY_TOWER_CODES: [&str; 3] = ["A", "B", "C"];
pub const ACCEPTANCE_UNIT_ID: &str = "A-12-03";

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum UnitStatus {
    Available,
    Sold,
    Reserved,
    Unavailable,
}

impl UnitStatus {
    #[must_use]
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Available => "available",
            Self::Sold => "sold",
            Self::Reserved => "reserved",
            Self::Unavailable => "unavailable",
        }
    }

    #[must_use]
    pub fn parse(value: &str) -> Self {
        match value {
            "sold" => Self::Sold,
            "reserved" => Self::Reserved,
            "unavailable" => Self::Unavailable,
            _ => Self::Available,
        }
    }

    #[must_use]
    pub fn label(&self) -> &'static str {
        match self {
            Self::Available => "Available",
            Self::Sold => "Sold",
            Self::Reserved => "Reserved",
            Self::Unavailable => "Unavailable",
        }
    }

    #[must_use]
    pub fn color(&self) -> &'static str {
        match self {
            Self::Available => "#5f9f72",
            Self::Sold => "#b05252",
            Self::Reserved => "#d39a45",
            Self::Unavailable => "#777777",
        }
    }

    #[must_use]
    pub fn description(&self) -> &'static str {
        match self {
            Self::Available => "Open for a demonstration site-visit request.",
            Self::Sold => "This fictional residence has been marked sold.",
            Self::Reserved => "This fictional residence is currently reserved.",
            Self::Unavailable => "This fictional residence is not being offered.",
        }
    }
}

#[derive(Clone, Debug)]
pub struct Tower {
    pub code: &'static str,
    pub id: &'static str,
    pub name: &'static str,
    pub total_floors: u32,
    pub units_per_floor: u32,
    pub position: (f64, f64),
}

pub const TOWERS: [Tower; 3] = [
    Tower {
        code: "A",
        id: "tower-sky-gardens-a",
        name: "Tower A · Aurelia",
        total_floors: INVENTORY_FLOOR_COUNT,
        units_per_floor: INVENTORY_UNITS_PER_FLOOR,
        position: (-7.2, -1.5),
    },
    Tower {
        code: "B",
        id: "tower-sky-gardens-b",
        name: "Tower B · Borealis",
        total_floors: INVENTORY_FLOOR_COUNT,
        units_per_floor: INVENTORY_UNITS_PER_FLOOR,
        position: (0.0, -3.8),
    },
    Tower {
        code: "C",
        id: "tower-sky-gardens-c",
        name: "Tower C · Celeste",
        total_floors: INVENTORY_FLOOR_COUNT,
        units_per_floor: INVENTORY_UNITS_PER_FLOOR,
        position: (7.2, -1.5),
    },
];

#[derive(Clone, Debug)]
pub struct Blueprint {
    pub sequence: u32,
    pub configuration: &'static str,
    pub bedrooms: u32,
    pub bathrooms: u32,
    pub carpet_area_sqft: u32,
    pub built_up_area_sqft: u32,
    pub facing: &'static str,
    pub base_price_inr: f64,
    pub interior_image: (&'static str, &'static str),
}

pub const BLUEPRINTS: [Blueprint; 4] = [
    Blueprint {
        sequence: 1,
        configuration: "2 BHK Classic",
        bedrooms: 2,
        bathrooms: 2,
        carpet_area_sqft: 980,
        built_up_area_sqft: 1_240,
        facing: "East",
        base_price_inr: 14_500_000.0,
        interior_image: (
            "/images/residence-aurum.jpg",
            "Fictional interior mood for a two-bedroom residence",
        ),
    },
    Blueprint {
        sequence: 2,
        configuration: "3 BHK Signature",
        bedrooms: 3,
        bathrooms: 3,
        carpet_area_sqft: 1_320,
        built_up_area_sqft: 1_680,
        facing: "West",
        base_price_inr: 20_500_000.0,
        interior_image: (
            "/images/residence-courtyard.jpg",
            "Fictional interior mood for a three-bedroom residence",
        ),
    },
    Blueprint {
        sequence: 3,
        configuration: "3 BHK Premium",
        bedrooms: 3,
        bathrooms: 3,
        carpet_area_sqft: 1_540,
        built_up_area_sqft: 1_960,
        facing: "North-East",
        base_price_inr: 24_500_000.0,
        interior_image: (
            "/images/residence-ivory.jpg",
            "Fictional interior mood for a premium corner residence",
        ),
    },
    Blueprint {
        sequence: 4,
        configuration: "4 BHK Sky Residence",
        bedrooms: 4,
        bathrooms: 5,
        carpet_area_sqft: 1_980,
        built_up_area_sqft: 2_520,
        facing: "South-West",
        base_price_inr: 33_500_000.0,
        interior_image: (
            "/images/residences/skyline-financial-district.jpg",
            "Fictional interior mood for a sky residence",
        ),
    },
];

#[derive(Clone, Debug)]
pub struct InventoryUnit {
    pub id: String,
    pub tower_code: &'static str,
    pub floor_number: u32,
    pub sequence: u32,
    pub configuration: &'static str,
    pub bedrooms: u32,
    pub bathrooms: u32,
    pub carpet_area_sqft: u32,
    pub built_up_area_sqft: u32,
    pub facing: &'static str,
    pub price_inr: i64,
    pub status: UnitStatus,
    pub interior_image: (&'static str, &'static str),
    pub room_ids: Vec<String>,
}

impl InventoryUnit {
    #[must_use]
    pub fn tower(&self) -> &'static Tower {
        tower_by_code(self.tower_code).unwrap_or(&TOWERS[0])
    }

    #[must_use]
    pub fn tower_id(&self) -> String {
        format!("tower-sky-gardens-{}", self.tower_code.to_lowercase())
    }

    #[must_use]
    pub fn floor_id(&self) -> String {
        format!(
            "floor-sky-gardens-{}-{:02}",
            self.tower_code.to_lowercase(),
            self.floor_number
        )
    }

    /// Compact JSON payload for the hydration bundle.
    #[must_use]
    pub fn to_value(&self) -> crate::json::Value {
        use crate::json::Value;
        Value::obj(vec![
            ("id", Value::str(&self.id)),
            ("tower", Value::str(self.tower_code)),
            ("floor", Value::int(i64::from(self.floor_number))),
            ("sequence", Value::int(i64::from(self.sequence))),
            ("configuration", Value::str(self.configuration)),
            ("bedrooms", Value::int(i64::from(self.bedrooms))),
            ("bathrooms", Value::int(i64::from(self.bathrooms))),
            (
                "carpetAreaSqft",
                Value::int(i64::from(self.carpet_area_sqft)),
            ),
            (
                "builtUpAreaSqft",
                Value::int(i64::from(self.built_up_area_sqft)),
            ),
            ("facing", Value::str(self.facing)),
            ("priceInr", Value::num(self.price_inr as f64)),
            ("status", Value::str(self.status.as_str())),
            (
                "interior",
                Value::obj(vec![
                    ("src", Value::str(self.interior_image.0)),
                    ("alt", Value::str(self.interior_image.1)),
                ]),
            ),
            (
                "roomIds",
                Value::Arr(self.room_ids.iter().map(Value::str).collect()),
            ),
            ("towerName", Value::str(self.tower().name)),
        ])
    }

    #[must_use]
    pub fn can_schedule_visit(&self) -> bool {
        self.status == UnitStatus::Available
    }
}

#[must_use]
pub fn tower_by_code(code: &str) -> Option<&'static Tower> {
    TOWERS.iter().find(|tower| tower.code == code)
}

/// FNV-1a over UTF-16 code units with unsigned 32-bit wrapping arithmetic,
/// exactly like the reference implementation.
#[must_use]
pub fn hash_inventory_id(value: &str) -> u32 {
    let mut hash: u32 = 2_166_136_261;
    for character in value.chars() {
        let code = character as u32;
        if code > 0xFFFF {
            // Surrogate pairs: the reference iterates UTF-16 code units.
            let adjusted = code - 0x1_0000;
            for unit in [0xD800 + (adjusted >> 10), 0xDC00 + (adjusted & 0x3FF)] {
                hash ^= unit;
                hash = hash.wrapping_mul(16_777_619);
            }
        } else {
            hash ^= code;
            hash = hash.wrapping_mul(16_777_619);
        }
    }
    hash
}

#[must_use]
pub fn deterministic_availability(unit_id: &str) -> UnitStatus {
    if unit_id == ACCEPTANCE_UNIT_ID {
        return UnitStatus::Available;
    }
    let bucket = hash_inventory_id(unit_id) % 100;
    if bucket < 59 {
        UnitStatus::Available
    } else if bucket < 74 {
        UnitStatus::Sold
    } else if bucket < 87 {
        UnitStatus::Reserved
    } else {
        UnitStatus::Unavailable
    }
}

fn round_to_fifty_thousand(value: f64) -> i64 {
    ((value / 50_000.0).round() * 50_000.0) as i64
}

#[must_use]
pub fn price_for(tower_code: &str, floor: u32, sequence: u32) -> i64 {
    let blueprint = BLUEPRINTS
        .get((sequence.saturating_sub(1)) as usize)
        .unwrap_or(&BLUEPRINTS[0]);
    let multiplier = match tower_code {
        "B" => 1.04,
        "C" => 1.09,
        _ => 1.0,
    };
    let factor = 1.0 + (f64::from(floor) - 1.0) * 0.008;
    round_to_fifty_thousand(blueprint.base_price_inr * multiplier * factor)
}

#[must_use]
pub fn unit_id(tower_code: &str, floor: u32, sequence: u32) -> String {
    format!("{tower_code}-{floor:02}-{sequence:02}")
}

/// Room blueprint derived from the unit configuration.
pub struct RoomBlueprint {
    pub suffix: &'static str,
    pub name: &'static str,
    pub room_type: &'static str,
    pub area_sqft: f64,
    pub dimensions: Option<&'static str>,
}

#[must_use]
pub fn room_blueprints(unit: &InventoryUnit) -> Vec<RoomBlueprint> {
    let carpet = f64::from(unit.carpet_area_sqft);
    let mut rooms = vec![
        RoomBlueprint {
            suffix: "living",
            name: "Living & Dining",
            room_type: "living",
            area_sqft: (carpet * 0.28).round(),
            dimensions: Some(if unit.bedrooms >= 3 {
                "20 ft × 18 ft"
            } else {
                "17 ft × 15 ft"
            }),
        },
        RoomBlueprint {
            suffix: "kitchen",
            name: "Kitchen",
            room_type: "kitchen",
            area_sqft: (carpet * 0.11).round(),
            dimensions: None,
        },
        RoomBlueprint {
            suffix: "primary",
            name: "Primary Bedroom",
            room_type: "bedroom",
            area_sqft: (carpet * 0.17).round(),
            dimensions: Some("14 ft × 13 ft"),
        },
        RoomBlueprint {
            suffix: "bedroom-2",
            name: "Bedroom Two",
            room_type: "bedroom",
            area_sqft: (carpet * 0.13).round(),
            dimensions: Some("12 ft × 12 ft"),
        },
    ];
    if unit.bedrooms >= 3 {
        rooms.push(RoomBlueprint {
            suffix: "bedroom-3",
            name: "Bedroom Three",
            room_type: "bedroom",
            area_sqft: (carpet * 0.12).round(),
            dimensions: Some("11 ft 6 in × 12 ft"),
        });
    }
    if unit.bedrooms >= 4 {
        rooms.push(RoomBlueprint {
            suffix: "bedroom-4",
            name: "Bedroom Four",
            room_type: "bedroom",
            area_sqft: (carpet * 0.12).round(),
            dimensions: Some("12 ft × 12 ft"),
        });
    }
    rooms.push(RoomBlueprint {
        suffix: "balcony",
        name: "Sky Balcony",
        room_type: "balcony",
        area_sqft: (carpet * 0.07).round(),
        dimensions: Some("10 ft × 6 ft"),
    });
    rooms
}

/// Full generated inventory, before admin overrides are applied.
#[must_use]
pub fn generate() -> Vec<InventoryUnit> {
    let mut units = Vec::with_capacity(240);
    for tower in &TOWERS {
        for floor in 1..=INVENTORY_FLOOR_COUNT {
            for blueprint in &BLUEPRINTS {
                let id = unit_id(tower.code, floor, blueprint.sequence);
                let mut unit = InventoryUnit {
                    id: id.clone(),
                    tower_code: tower.code,
                    floor_number: floor,
                    sequence: blueprint.sequence,
                    configuration: blueprint.configuration,
                    bedrooms: blueprint.bedrooms,
                    bathrooms: blueprint.bathrooms,
                    carpet_area_sqft: blueprint.carpet_area_sqft,
                    built_up_area_sqft: blueprint.built_up_area_sqft,
                    facing: blueprint.facing,
                    price_inr: price_for(tower.code, floor, blueprint.sequence),
                    status: deterministic_availability(&id),
                    interior_image: blueprint.interior_image,
                    room_ids: Vec::new(),
                };
                unit.room_ids = room_blueprints(&unit)
                    .iter()
                    .map(|room| format!("room-{}-{}", unit.id.to_lowercase(), room.suffix))
                    .collect();
                units.push(unit);
            }
        }
    }
    units
}

/// Applies admin overrides after generation, mirroring the reference where
/// availability edits win over deterministic defaults.
#[must_use]
pub fn with_overrides(overrides: &BTreeMap<String, UnitStatus>) -> Vec<InventoryUnit> {
    let mut units = generate();
    for unit in &mut units {
        if let Some(status) = overrides.get(&unit.id) {
            unit.status = status.clone();
        }
    }
    units
}

#[must_use]
pub fn find<'a>(units: &'a [InventoryUnit], id: &str) -> Option<&'a InventoryUnit> {
    units.iter().find(|unit| unit.id == id)
}

#[must_use]
pub fn for_tower<'a>(units: &'a [InventoryUnit], code: &str) -> Vec<&'a InventoryUnit> {
    units
        .iter()
        .filter(|unit| unit.tower_code == code)
        .collect()
}

#[must_use]
pub fn for_floor<'a>(units: &'a [InventoryUnit], code: &str, floor: u32) -> Vec<&'a InventoryUnit> {
    units
        .iter()
        .filter(|unit| unit.tower_code == code && unit.floor_number == floor)
        .collect()
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct AvailabilityCounts {
    pub available: usize,
    pub sold: usize,
    pub reserved: usize,
    pub unavailable: usize,
}

impl AvailabilityCounts {
    #[must_use]
    pub fn total(&self) -> usize {
        self.available + self.sold + self.reserved + self.unavailable
    }
}

#[must_use]
pub fn counts<'a>(units: impl IntoIterator<Item = &'a InventoryUnit>) -> AvailabilityCounts {
    let mut counts = AvailabilityCounts::default();
    for unit in units {
        match unit.status {
            UnitStatus::Available => counts.available += 1,
            UnitStatus::Sold => counts.sold += 1,
            UnitStatus::Reserved => counts.reserved += 1,
            UnitStatus::Unavailable => counts.unavailable += 1,
        }
    }
    counts
}

#[must_use]
pub fn price_range<'a>(units: impl IntoIterator<Item = &'a InventoryUnit>) -> Option<(i64, i64)> {
    let mut min = i64::MAX;
    let mut max = i64::MIN;
    let mut seen = false;
    for unit in units {
        seen = true;
        min = min.min(unit.price_inr);
        max = max.max(unit.price_inr);
    }
    seen.then_some((min, max))
}

#[cfg(test)]
mod tests {
    use super::{
        ACCEPTANCE_UNIT_ID, INVENTORY_FLOOR_COUNT, TOWERS, UnitStatus, counts,
        deterministic_availability, find, for_floor, for_tower, generate, hash_inventory_id,
        price_for, room_blueprints,
    };
    use crate::json;
    use std::collections::BTreeMap;

    const FIXTURE: &str = include_str!("../../../fixtures/inventory.json");

    #[test]
    fn generates_exactly_240_unique_units() {
        let units = generate();
        assert_eq!(units.len(), 240);
        let mut ids: Vec<&str> = units.iter().map(|unit| unit.id.as_str()).collect();
        ids.sort_unstable();
        ids.dedup();
        assert_eq!(ids.len(), 240);
        for tower in &TOWERS {
            assert_eq!(for_tower(&units, tower.code).len(), 80);
            assert_eq!(tower.total_floors, INVENTORY_FLOOR_COUNT);
        }
        let counts = counts(&units);
        assert_eq!(counts.total(), 240);
    }

    #[test]
    fn acceptance_unit_is_available_and_ordered() {
        let units = generate();
        let unit = find(&units, ACCEPTANCE_UNIT_ID).expect("A-12-03 exists");
        assert_eq!(unit.tower_code, "A");
        assert_eq!(unit.floor_number, 12);
        assert_eq!(unit.sequence, 3);
        assert_eq!(unit.status, UnitStatus::Available);
        let floor: Vec<&str> = for_floor(&units, "A", 12)
            .iter()
            .map(|unit| unit.id.as_str())
            .collect();
        assert_eq!(floor, vec!["A-12-01", "A-12-02", "A-12-03", "A-12-04"]);
        assert_eq!(room_blueprints(unit).len(), unit.room_ids.len());
    }

    #[test]
    fn hash_and_prices_match_the_reference_fixture() {
        let fixture = json::parse(FIXTURE).expect("inventory fixture parses");
        for expected in fixture.list("units") {
            let id = expected.s("id");
            assert_eq!(
                deterministic_availability(id).as_str(),
                expected.s("status"),
                "status {id}"
            );
            let tower = expected.s("towerCode");
            let floor = expected.i("floorNumber") as u32;
            let sequence = expected.i("sequence") as u32;
            assert_eq!(
                price_for(tower, floor, sequence),
                expected.i("priceInr"),
                "price {id}"
            );
            assert_eq!(
                hash_inventory_id(id),
                expected.i("hash") as u32,
                "hash {id}"
            );
        }
        // Spot-check known values from the TypeScript implementation.
        assert_eq!(price_for("A", 1, 1), 14_500_000);
        assert_eq!(price_for("C", 20, 4), 42_050_000);
        assert_eq!(hash_inventory_id("A-12-03"), 1_193_357_198);
    }

    #[test]
    fn overrides_are_applied_after_generation() {
        let mut overrides = BTreeMap::new();
        overrides.insert("A-12-03".to_string(), UnitStatus::Sold);
        let units = super::with_overrides(&overrides);
        assert_eq!(
            find(&units, "A-12-03").map(|unit| unit.status.clone()),
            Some(UnitStatus::Sold)
        );
        assert_eq!(units.len(), 240);
    }
}
