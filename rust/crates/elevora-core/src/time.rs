//! Civil date and Asia/Kolkata clock helpers.
//!
//! `Asia/Kolkata` is UTC+05:30 with no daylight saving, so the conversion is a
//! fixed offset. Date arithmetic follows Howard Hinnant's `days_from_civil` /
//! `civil_from_days` algorithms, which are exact for the supported range.

use std::time::{SystemTime, UNIX_EPOCH};

pub const KOLKATA_OFFSET_SECONDS: i64 = 5 * 3600 + 30 * 60;
pub const SECONDS_PER_DAY: i64 = 86_400;

/// Current UNIX time in seconds.
#[must_use]
pub fn now_epoch_seconds() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |duration| duration.as_secs() as i64)
}

/// Days since 1970-01-01 for a proleptic Gregorian date.
#[must_use]
pub fn days_from_civil(year: i64, month: i64, day: i64) -> i64 {
    let year = if month <= 2 { year - 1 } else { year };
    let era = if year >= 0 { year } else { year - 399 } / 400;
    let year_of_era = year - era * 400;
    let month_index = (month + 9) % 12;
    let day_of_year = (153 * month_index + 2) / 5 + day - 1;
    let day_of_era = year_of_era * 365 + year_of_era / 4 - year_of_era / 100 + day_of_year;
    era * 146_097 + day_of_era - 719_468
}

/// Proleptic Gregorian date for a day count since 1970-01-01.
#[must_use]
pub fn civil_from_days(days: i64) -> (i64, i64, i64) {
    let days = days + 719_468;
    let era = if days >= 0 { days } else { days - 146_096 } / 146_097;
    let day_of_era = days - era * 146_097;
    let year_of_era =
        (day_of_era - day_of_era / 1460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let year = year_of_era + era * 400;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let month_index = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * month_index + 2) / 5 + 1;
    let month = if month_index < 10 {
        month_index + 3
    } else {
        month_index - 9
    };
    (if month <= 2 { year + 1 } else { year }, month, day)
}

/// Weekday with Sunday = 0.
#[must_use]
pub fn weekday_from_days(days: i64) -> i64 {
    (days + 4).rem_euclid(7)
}

/// `YYYY-MM-DD` for the given epoch seconds in Asia/Kolkata.
#[must_use]
pub fn kolkata_date_string(epoch_seconds: i64) -> String {
    let local = epoch_seconds + KOLKATA_OFFSET_SECONDS;
    let days = local.div_euclid(SECONDS_PER_DAY);
    let (year, month, day) = civil_from_days(days);
    format!("{year:04}-{month:02}-{day:02}")
}

/// Hour and minute (24h) in Asia/Kolkata.
#[must_use]
pub fn kolkata_clock(epoch_seconds: i64) -> (i64, i64) {
    let local = (epoch_seconds + KOLKATA_OFFSET_SECONDS).rem_euclid(SECONDS_PER_DAY);
    (local / 3600, (local % 3600) / 60)
}

/// Parses `YYYY-MM-DD`, validating that the components exist.
#[must_use]
pub fn parse_date(value: &str) -> Option<(i64, i64, i64)> {
    let bytes = value.as_bytes();
    if bytes.len() != 10 || bytes[4] != b'-' || bytes[7] != b'-' {
        return None;
    }
    let year = value.get(0..4)?.parse::<i64>().ok()?;
    let month = value.get(5..7)?.parse::<i64>().ok()?;
    let day = value.get(8..10)?.parse::<i64>().ok()?;
    if !(1..=12).contains(&month) || !(1..=31).contains(&day) {
        return None;
    }
    let round_trip = civil_from_days(days_from_civil(year, month, day));
    if round_trip != (year, month, day) {
        return None;
    }
    Some((year, month, day))
}

/// Adds days to a `YYYY-MM-DD` date string.
#[must_use]
pub fn add_days(date: &str, days: i64) -> String {
    let Some((year, month, day)) = parse_date(date) else {
        return date.to_string();
    };
    let (year, month, day) = civil_from_days(days_from_civil(year, month, day) + days);
    format!("{year:04}-{month:02}-{day:02}")
}

/// True for Sundays in the given calendar date.
#[must_use]
pub fn is_sunday(date: &str) -> bool {
    parse_date(date)
        .is_some_and(|(year, month, day)| weekday_from_days(days_from_civil(year, month, day)) == 0)
}

/// `Monday, 28 December 2026` for booking summaries.
#[must_use]
pub fn format_long_date(date: &str) -> String {
    const WEEKDAYS: [&str; 7] = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
    ];
    const MONTHS: [&str; 12] = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
    ];
    let Some((year, month, day)) = parse_date(date) else {
        return date.to_string();
    };
    let weekday = weekday_from_days(days_from_civil(year, month, day));
    format!(
        "{}, {day} {} {year}",
        WEEKDAYS[weekday as usize],
        MONTHS[(month - 1) as usize]
    )
}

/// ISO-8601 UTC timestamp with milliseconds, matching `Date.toISOString()`.
#[must_use]
pub fn iso_from_epoch(epoch_seconds: i64, millis: u32) -> String {
    let (year, month, day) = civil_from_days(epoch_seconds.div_euclid(SECONDS_PER_DAY));
    let seconds_of_day = epoch_seconds.rem_euclid(SECONDS_PER_DAY);
    format!(
        "{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}.{millis:03}Z",
        seconds_of_day / 3600,
        (seconds_of_day % 3600) / 60,
        seconds_of_day % 60
    )
}

/// Current instant as an ISO-8601 UTC timestamp.
#[must_use]
pub fn iso_timestamp() -> String {
    let duration = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default();
    iso_from_epoch(duration.as_secs() as i64, duration.subsec_millis())
}

/// Parses the ISO-8601 subset produced by [`iso_from_epoch`] back to epoch
/// seconds. Returns `None` for anything else.
#[must_use]
pub fn parse_iso_seconds(value: &str) -> Option<i64> {
    let date = value.get(0..10)?;
    let (year, month, day) = parse_date(date)?;
    let clock = value.get(11..19)?;
    let hour = clock.get(0..2)?.parse::<i64>().ok()?;
    let minute = clock.get(3..5)?.parse::<i64>().ok()?;
    let second = clock.get(6..8)?.parse::<i64>().ok()?;
    Some(days_from_civil(year, month, day) * SECONDS_PER_DAY + hour * 3600 + minute * 60 + second)
}

/// RFC 7231 date used by `Set-Cookie` `Expires`.
#[must_use]
pub fn http_date(epoch_seconds: i64) -> String {
    const WEEKDAYS: [&str; 7] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const MONTHS: [&str; 12] = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    let days = epoch_seconds.div_euclid(SECONDS_PER_DAY);
    let (year, month, day) = civil_from_days(days);
    let weekday = weekday_from_days(days) as usize;
    let seconds_of_day = epoch_seconds.rem_euclid(SECONDS_PER_DAY);
    format!(
        "{}, {day:02} {} {year} {:02}:{:02}:{:02} GMT",
        WEEKDAYS[weekday],
        MONTHS[(month - 1) as usize],
        seconds_of_day / 3600,
        (seconds_of_day % 3600) / 60,
        seconds_of_day % 60
    )
}

#[cfg(test)]
mod tests {
    use super::{
        add_days, days_from_civil, format_long_date, is_sunday, kolkata_date_string, parse_date,
        parse_iso_seconds,
    };

    #[test]
    fn converts_epochs_to_kolkata_dates() {
        // 2026-12-26T04:30:00Z is 10:00 IST on Saturday 26 December 2026.
        assert_eq!(kolkata_date_string(1_798_259_400), "2026-12-26");
        // 2026-12-26T19:00:00Z is 00:30 IST on Sunday 27 December 2026.
        assert_eq!(kolkata_date_string(1_798_311_600), "2026-12-27");
    }

    #[test]
    fn adds_days_across_month_and_year_boundaries() {
        assert_eq!(add_days("2026-12-31", 1), "2027-01-01");
        assert_eq!(add_days("2026-02-28", 1), "2026-03-01");
        assert_eq!(add_days("2026-12-26", 90), "2027-03-26");
        assert_eq!(add_days("2026-12-26", -1), "2026-12-25");
    }

    #[test]
    fn detects_sundays_and_labels_dates() {
        assert!(is_sunday("2026-12-27"));
        assert!(!is_sunday("2026-12-26"));
        assert_eq!(format_long_date("2026-12-28"), "Monday, 28 December 2026");
    }

    #[test]
    fn validates_date_strings() {
        assert!(parse_date("2026-02-29").is_none());
        assert!(parse_date("2024-02-29").is_some());
        assert!(parse_date("not-a-date").is_none());
        assert_eq!(days_from_civil(2026, 12, 26), 20_813);
    }

    #[test]
    fn rounds_trips_iso_timestamps() {
        let epoch = 1_798_259_400;
        let iso = super::iso_from_epoch(epoch, 250);
        assert_eq!(iso, "2026-12-26T04:30:00.250Z");
        assert_eq!(parse_iso_seconds(&iso), Some(epoch));
    }
}
