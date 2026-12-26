//! Site-visit booking rules for Asia/Kolkata.
//!
//! Pure logic ported from `src/lib/booking-schedule.ts` and
//! `src/services/booking/local-booking.ts`. Persistence and mutual exclusion
//! live in [`crate::store`]; this module owns validation, references and the
//! availability projection.

use crate::catalog::catalog;
use crate::json::Value;
use crate::time::{
    add_days, is_sunday as date_is_sunday, kolkata_clock, kolkata_date_string, parse_date,
};

#[derive(Clone, Copy, Debug)]
pub struct Rules {
    pub capacity: usize,
    pub max_visitors: u32,
    pub lead_days: i64,
    pub horizon_days: i64,
}

impl Rules {
    #[must_use]
    pub fn from_catalog() -> Self {
        Self {
            capacity: catalog().booking_rule("slotCapacity").max(1) as usize,
            max_visitors: catalog().booking_rule("maxVisitors").max(1) as u32,
            lead_days: catalog().booking_rule("leadDays").max(0),
            horizon_days: catalog().booking_rule("horizonDays").max(1),
        }
    }
}

/// Slot identifiers in display order (`10:00` … `17:00`).
#[must_use]
pub fn slot_ids() -> Vec<String> {
    catalog()
        .time_slots()
        .iter()
        .map(|slot| slot.id.to_string())
        .collect()
}

#[must_use]
pub fn slot_label(id: &str) -> String {
    catalog()
        .time_slots()
        .iter()
        .find(|slot| slot.id == id)
        .map_or_else(|| id.to_string(), |slot| slot.label.to_string())
}

#[must_use]
pub fn earliest_date(now: i64, rules: Rules) -> String {
    add_days(&kolkata_date_string(now), rules.lead_days)
}

#[must_use]
pub fn latest_date(now: i64, rules: Rules) -> String {
    add_days(&kolkata_date_string(now), rules.horizon_days)
}

/// True when the date is inside the booking window (1–90 days ahead by default).
#[must_use]
pub fn is_bookable_date(date: &str, now: i64, rules: Rules) -> bool {
    if parse_date(date).is_none() {
        return false;
    }
    let earliest = earliest_date(now, rules);
    let latest = latest_date(now, rules);
    date >= earliest.as_str() && date <= latest.as_str()
}

#[must_use]
pub fn is_sunday(date: &str) -> bool {
    date_is_sunday(date)
}

#[must_use]
pub fn is_past_slot(date: &str, slot: &str, now: i64) -> bool {
    let today = kolkata_date_string(now);
    if date < today.as_str() {
        return true;
    }
    if date > today.as_str() {
        return false;
    }
    let Some((slot_hour, slot_minute)) = parse_slot(slot) else {
        return true;
    };
    let (hour, minute) = kolkata_clock(now);
    hour > slot_hour || (hour == slot_hour && minute >= slot_minute)
}

fn parse_slot(slot: &str) -> Option<(i64, i64)> {
    let (hour, minute) = slot.split_once(':')?;
    Some((hour.parse().ok()?, minute.parse().ok()?))
}

/// Bookable slots for a date. Closed (Sunday / out-of-window) dates have none.
#[must_use]
pub fn available_slots(date: &str, now: i64, rules: Rules) -> Vec<String> {
    if !is_bookable_date(date, now, rules) || is_sunday(date) {
        return Vec::new();
    }
    slot_ids()
        .into_iter()
        .filter(|slot| !is_past_slot(date, slot, now))
        .collect()
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum BookingStatus {
    Requested,
    Confirmed,
    Rescheduled,
    Cancelled,
    Completed,
}

impl BookingStatus {
    #[must_use]
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Requested => "requested",
            Self::Confirmed => "confirmed",
            Self::Rescheduled => "rescheduled",
            Self::Cancelled => "cancelled",
            Self::Completed => "completed",
        }
    }

    #[must_use]
    pub fn label(&self) -> &'static str {
        match self {
            Self::Requested => "Requested",
            Self::Confirmed => "Confirmed",
            Self::Rescheduled => "Rescheduled",
            Self::Cancelled => "Cancelled",
            Self::Completed => "Completed",
        }
    }

    #[must_use]
    pub fn parse(value: &str) -> Self {
        match value {
            "confirmed" => Self::Confirmed,
            "rescheduled" => Self::Rescheduled,
            "cancelled" => Self::Cancelled,
            "completed" => Self::Completed,
            _ => Self::Requested,
        }
    }

    #[must_use]
    pub fn is_active(&self) -> bool {
        !matches!(self, Self::Cancelled)
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Booking {
    pub id: String,
    pub reference: String,
    pub user_id: String,
    pub customer_name: String,
    pub email: String,
    pub phone: String,
    pub property_id: String,
    pub property_title: String,
    pub preferred_date: String,
    pub time_slot: String,
    pub visitors: u32,
    pub visit_type: String,
    pub message: String,
    pub status: BookingStatus,
    pub created_at: String,
    pub updated_at: String,
    pub cancelled_at: Option<String>,
    pub rescheduled_from: Option<(String, String)>,
}

impl Booking {
    #[must_use]
    pub fn to_json(&self) -> Value {
        Value::obj(vec![
            ("id", Value::str(self.id.clone())),
            ("reference", Value::str(self.reference.clone())),
            ("userId", Value::str(self.user_id.clone())),
            ("customerName", Value::str(self.customer_name.clone())),
            ("email", Value::str(self.email.clone())),
            ("phone", Value::str(self.phone.clone())),
            ("propertyId", Value::str(self.property_id.clone())),
            ("propertyTitle", Value::str(self.property_title.clone())),
            ("preferredDate", Value::str(self.preferred_date.clone())),
            ("timeSlot", Value::str(self.time_slot.clone())),
            ("visitors", Value::int(i64::from(self.visitors))),
            ("visitType", Value::str(self.visit_type.clone())),
            ("message", Value::str(self.message.clone())),
            ("status", Value::str(self.status.as_str())),
            ("createdAt", Value::str(self.created_at.clone())),
            ("updatedAt", Value::str(self.updated_at.clone())),
            (
                "cancelledAt",
                self.cancelled_at.clone().map_or(Value::Null, Value::str),
            ),
            (
                "rescheduledFrom",
                self.rescheduled_from
                    .as_ref()
                    .map_or(Value::Null, |(date, slot)| {
                        Value::obj(vec![
                            ("date", Value::str(date.clone())),
                            ("timeSlot", Value::str(slot.clone())),
                        ])
                    }),
            ),
        ])
    }

    #[must_use]
    pub fn from_json(value: &Value) -> Option<Self> {
        Some(Self {
            id: value.s("id").to_string(),
            reference: value.s("reference").to_string(),
            user_id: value.s("userId").to_string(),
            customer_name: value.s("customerName").to_string(),
            email: value.s("email").to_string(),
            phone: value.s("phone").to_string(),
            property_id: value.s("propertyId").to_string(),
            property_title: value.s("propertyTitle").to_string(),
            preferred_date: value.s("preferredDate").to_string(),
            time_slot: value.s("timeSlot").to_string(),
            visitors: value.i("visitors") as u32,
            visit_type: value.s("visitType").to_string(),
            message: value.s("message").to_string(),
            status: BookingStatus::parse(value.s("status")),
            created_at: value.s("createdAt").to_string(),
            updated_at: value.s("updatedAt").to_string(),
            cancelled_at: value
                .get("cancelledAt")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            rescheduled_from: value
                .get("rescheduledFrom")
                .map(|from| (from.s("date").to_string(), from.s("timeSlot").to_string())),
        })
    }
}

#[derive(Clone, Debug)]
pub struct BookingInput {
    pub user_id: String,
    pub customer_name: String,
    pub email: String,
    pub phone: String,
    pub property_id: String,
    pub property_title: String,
    pub preferred_date: String,
    pub time_slot: String,
    pub visitors: u32,
    pub visit_type: String,
    pub message: String,
}

#[must_use]
pub fn slot_key(user_id: &str, property_id: &str, date: &str, slot: &str) -> String {
    format!("{user_id}:{property_id}:{date}:{slot}")
}

/// `ELV-B-YYYYMMDD-XXXXXX` reference derived from the booking id.
#[must_use]
pub fn reference_for(booking_id: &str, now: i64) -> String {
    let date = kolkata_date_string(now).replace('-', "");
    let tail: String = booking_id
        .chars()
        .filter(char::is_ascii_alphanumeric)
        .collect::<String>()
        .chars()
        .rev()
        .take(6)
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .collect::<String>()
        .to_uppercase();
    format!("ELV-B-{date}-{tail}")
}

#[must_use]
pub fn is_valid_email(email: &str) -> bool {
    let email = email.trim();
    let Some((local, domain)) = email.split_once('@') else {
        return false;
    };
    !local.is_empty()
        && !domain.is_empty()
        && domain.contains('.')
        && !domain.starts_with('.')
        && !domain.ends_with('.')
        && !email.contains(char::is_whitespace)
        && !email.contains("..")
}

/// Validates the shape of a new booking request before any capacity check.
///
/// # Errors
/// Returns the same user-facing messages as the TypeScript reference.
pub fn validate_input(input: &BookingInput, now: i64, rules: Rules) -> Result<(), String> {
    if !is_bookable_date(&input.preferred_date, now, rules) {
        return Err(
            "Choose a future date within the next 90 days. Same-day visits are not available."
                .to_string(),
        );
    }
    if !available_slots(&input.preferred_date, now, rules).contains(&input.time_slot) {
        return Err(
            "That time slot is not available. Choose another date or time in Asia/Kolkata."
                .to_string(),
        );
    }
    if input.visitors < 1 || input.visitors > rules.max_visitors {
        return Err(format!(
            "The number of visitors must be between 1 and {}.",
            rules.max_visitors
        ));
    }
    if input.customer_name.trim().len() < 2 {
        return Err("Please enter your full name.".to_string());
    }
    if !is_valid_email(&input.email) {
        return Err("Enter a valid email address.".to_string());
    }
    if input.phone.trim().len() > 20 {
        return Err("Please keep the phone number under 20 characters.".to_string());
    }
    if input.message.chars().count() > 600 {
        return Err("Please keep your message under 600 characters.".to_string());
    }
    if input.property_title.trim().is_empty() {
        return Err("Choose a property for the visit.".to_string());
    }
    Ok(())
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SlotAvailability {
    pub date: String,
    pub time_slot: String,
    pub capacity: usize,
    pub booked: usize,
    pub available: usize,
    pub is_past: bool,
    pub is_closed: bool,
}

#[must_use]
pub fn slot_availability(
    property_id: &str,
    date: &str,
    bookings: &[Booking],
    now: i64,
    rules: Rules,
) -> Vec<SlotAvailability> {
    let bookable = available_slots(date, now, rules);
    slot_ids()
        .into_iter()
        .map(|slot| {
            let booked = bookings
                .iter()
                .filter(|booking| {
                    booking.property_id == property_id
                        && booking.preferred_date == date
                        && booking.time_slot == slot
                        && booking.status.is_active()
                })
                .count();
            let is_closed = !bookable.contains(&slot);
            let is_past = is_past_slot(date, &slot, now);
            SlotAvailability {
                date: date.to_string(),
                time_slot: slot,
                capacity: rules.capacity,
                booked,
                available: if is_closed {
                    0
                } else {
                    rules.capacity.saturating_sub(booked)
                },
                is_past,
                is_closed,
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{
        BookingInput, Rules, available_slots, earliest_date, is_bookable_date, is_past_slot,
        is_valid_email, latest_date, reference_for, slot_availability, validate_input,
    };
    use crate::json;
    use crate::time::parse_date;

    const FIXTURE: &str = include_str!("../../../fixtures/booking.json");
    // 2026-12-26T04:30:00Z == 10:00 IST on Saturday 26 December 2026.
    const NOW: i64 = 1_798_259_400;

    fn input(date: &str, slot: &str, visitors: u32) -> BookingInput {
        BookingInput {
            user_id: "demo-customer-01".to_string(),
            customer_name: "Aarav Demo".to_string(),
            email: "demo.customer@elevora.example".to_string(),
            phone: "+91 90000 00001".to_string(),
            property_id: "listing-aurum-sky-1204".to_string(),
            property_title: "The Aurum Sky Residences · 1204".to_string(),
            preferred_date: date.to_string(),
            time_slot: slot.to_string(),
            visitors,
            visit_type: "physical".to_string(),
            message: "Please show the corner residence.".to_string(),
        }
    }

    #[test]
    fn booking_window_matches_the_reference_fixture() {
        let rules = Rules::from_catalog();
        let fixture = json::parse(FIXTURE).expect("booking fixture parses");
        assert_eq!(rules.capacity, fixture.i("capacity") as usize);
        assert_eq!(rules.lead_days, fixture.i("leadDays"));
        assert_eq!(rules.horizon_days, fixture.i("horizonDays"));
        assert_eq!(earliest_date(NOW, rules), "2026-12-27");
        assert_eq!(latest_date(NOW, rules), "2027-03-26");
        for case in fixture.list("cases") {
            let date = case.s("date");
            assert_eq!(
                is_bookable_date(date, NOW, rules),
                case.b("bookable"),
                "bookable {date}"
            );
            assert_eq!(super::is_sunday(date), case.b("sunday"), "sunday {date}");
            let slots: Vec<String> = case
                .list("slots")
                .iter()
                .filter_map(json::Value::as_str)
                .map(ToString::to_string)
                .collect();
            assert_eq!(available_slots(date, NOW, rules), slots, "slots {date}");
            assert!(parse_date(date).is_some());
        }
    }

    #[test]
    fn rejects_out_of_window_and_sunday_dates() {
        let rules = Rules::from_catalog();
        assert!(!is_bookable_date("not-a-date", NOW, rules));
        assert!(
            !is_bookable_date("2026-12-26", NOW, rules),
            "same day is rejected"
        );
        assert!(
            !is_bookable_date("2027-03-27", NOW, rules),
            "beyond 90 days"
        );
        assert!(is_bookable_date("2026-12-27", NOW, rules));
        let sunday_slots = available_slots("2026-12-27", NOW, rules);
        assert!(sunday_slots.is_empty(), "Sundays are closed");
    }

    #[test]
    fn slots_close_as_the_day_progresses() {
        let rules = Rules::from_catalog();
        assert!(is_past_slot("2026-12-26", "10:00", NOW), "10:00 IST is now");
        assert!(!is_past_slot("2026-12-26", "11:00", NOW));
        assert!(!is_past_slot("2026-12-28", "10:00", NOW));
        assert!(is_past_slot("2026-12-25", "17:00", NOW));
        assert_eq!(
            available_slots("2026-12-26", NOW, rules),
            Vec::<String>::new(),
            "today is not bookable (lead day 1)"
        );
    }

    #[test]
    fn validation_messages_match_the_reference() {
        let rules = Rules::from_catalog();
        assert_eq!(
            validate_input(&input("2026-12-26", "11:00", 2), NOW, rules),
            Err(
                "Choose a future date within the next 90 days. Same-day visits are not available."
                    .to_string()
            )
        );
        assert!(validate_input(&input("2026-12-27", "11:00", 2), NOW, rules).is_err());
        assert_eq!(
            validate_input(&input("2026-12-28", "11:00", 5), NOW, rules),
            Err("The number of visitors must be between 1 and 4.".to_string())
        );
        assert_eq!(
            validate_input(&input("2026-12-28", "11:00", 0), NOW, rules),
            Err("The number of visitors must be between 1 and 4.".to_string())
        );
        assert!(validate_input(&input("2026-12-28", "11:00", 2), NOW, rules).is_ok());
        assert!(!is_valid_email("nope"));
        assert!(!is_valid_email("a@b"));
        assert!(is_valid_email("demo.customer@elevora.example"));
    }

    #[test]
    fn references_are_dated_and_uppercase() {
        let reference = reference_for("booking-abc123def456", NOW);
        assert_eq!(reference, "ELV-B-20261226-DEF456");
    }

    #[test]
    fn availability_projection_reports_capacity() {
        let rules = Rules::from_catalog();
        let slots = slot_availability("listing-aurum-sky-1204", "2026-12-28", &[], NOW, rules);
        assert_eq!(slots.len(), 7);
        assert!(slots.iter().all(|slot| slot.available == rules.capacity));
        assert!(slots.iter().all(|slot| !slot.is_closed));
        let sunday = slot_availability("listing-aurum-sky-1204", "2026-12-27", &[], NOW, rules);
        assert!(
            sunday
                .iter()
                .all(|slot| slot.available == 0 && slot.is_closed)
        );
    }
}
