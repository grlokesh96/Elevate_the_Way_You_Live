//! INR and area formatting that mirrors the TypeScript `Intl` helpers.

/// Rounds half away from zero, matching `Intl.NumberFormat`'s default rounding
/// for positive amounts (`maximumFractionDigits: 0`).
#[must_use]
pub fn round_half_away(value: f64) -> f64 {
    if value >= 0.0 {
        (value + 0.5).floor()
    } else {
        (value - 0.5).ceil()
    }
}

/// Groups digits using the Indian numbering system: 2,85,00,000.
#[must_use]
pub fn group_indian(digits: &str) -> String {
    let (sign, digits) = match digits.strip_prefix('-') {
        Some(rest) => ("-", rest),
        None => ("", digits),
    };
    let length = digits.len();
    if length <= 3 {
        return format!("{sign}{digits}");
    }
    let head = &digits[..length - 3];
    let tail = &digits[length - 3..];
    let mut groups: Vec<String> = Vec::new();
    let bytes = head.as_bytes();
    let mut end = bytes.len();
    while end > 0 {
        let start = end.saturating_sub(2);
        groups.push(head[start..end].to_string());
        end = start;
    }
    groups.reverse();
    format!("{sign}{},{tail}", groups.join(","))
}

/// Formats a rounded integer amount with Indian digit grouping.
#[must_use]
pub fn format_integer(value: i64) -> String {
    if value < 0 {
        format!("-{}", group_indian(&value.unsigned_abs().to_string()))
    } else {
        group_indian(&value.to_string())
    }
}

/// `1,234` — plain count with Indian digit grouping (`toLocaleString("en-IN")`).
#[must_use]
pub fn format_count(value: f64) -> String {
    format_integer(round_half_away(value) as i64)
}

/// `₹2,85,00,000` — Indian Rupee with zero fraction digits.
#[must_use]
pub fn format_inr(value: f64) -> String {
    let rounded = round_half_away(value);
    let integer = rounded as i64;
    format!("₹{}", format_integer(integer))
}

/// `2,140 sq. ft.`
#[must_use]
pub fn format_area(value: f64) -> String {
    let rounded = round_half_away(value) as i64;
    format!("{} sq. ft.", format_integer(rounded))
}

/// `₹2.85 Cr` with two digits unless the crore value is integral.
#[must_use]
pub fn format_crore(value: f64) -> String {
    let crore = value / 10_000_000.0;
    if crore == crore.trunc() {
        format!("₹{} Cr", crate::json::format_number(crore))
    } else {
        format!("₹{crore:.2} Cr")
    }
}

/// `₹1,23,456` for a value that must not be rounded oddly (per-sq-ft labels).
#[must_use]
pub fn format_inr_round(value: f64) -> String {
    format_inr(value)
}

/// Filter-chip label used by the search UI: `₹2.85 Cr` / `₹85 L`.
#[must_use]
pub fn format_price_filter_label(raw: &str) -> String {
    let Ok(amount) = raw.parse::<f64>() else {
        return String::new();
    };
    if amount == 0.0 || !amount.is_finite() {
        return String::new();
    }
    if amount >= 10_000_000.0 {
        format!("₹{:.2} Cr", amount / 10_000_000.0)
    } else {
        format!("₹{:.0} L", amount / 100_000.0)
    }
}

#[cfg(test)]
mod tests {
    use super::{format_area, format_crore, format_inr, format_price_filter_label};

    #[test]
    fn groups_digits_the_indian_way() {
        assert_eq!(format_inr(28_500_000.0), "₹2,85,00,000");
        assert_eq!(format_inr(97_500_000.0), "₹9,75,00,000");
        assert_eq!(format_inr(950.0), "₹950");
        assert_eq!(format_inr(1_000.0), "₹1,000");
        assert_eq!(format_inr(100_000.0), "₹1,00,000");
        assert_eq!(format_inr(2_140.4), "₹2,140");
    }

    #[test]
    fn formats_areas_and_crores() {
        assert_eq!(format_area(2_140.0), "2,140 sq. ft.");
        assert_eq!(format_area(4_800.0), "4,800 sq. ft.");
        assert_eq!(format_crore(28_500_000.0), "₹2.85 Cr");
        assert_eq!(format_crore(20_000_000.0), "₹2 Cr");
    }

    #[test]
    fn formats_filter_labels() {
        assert_eq!(format_price_filter_label("28500000"), "₹2.85 Cr");
        assert_eq!(format_price_filter_label("8500000"), "₹85 L");
        assert_eq!(format_price_filter_label(""), "");
    }
}
