//! Query-string parsing and serialisation with `application/x-www-form-urlencoded`
//! rules (`+` means space, `%XX` escapes UTF-8 bytes).

use std::collections::BTreeMap;

/// Ordered multi-map of query parameters, matching `URLSearchParams#get`
/// semantics (the first value wins) while preserving input order for stable
/// URL round-trips.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Query {
    pairs: Vec<(String, String)>,
}

impl Query {
    #[must_use]
    pub fn parse(raw: &str) -> Self {
        let raw = raw.strip_prefix('?').unwrap_or(raw);
        let mut pairs = Vec::new();
        for part in raw.split('&').filter(|part| !part.is_empty()) {
            let (key, value) = part.split_once('=').unwrap_or((part, ""));
            pairs.push((decode(key), decode(value)));
        }
        Self { pairs }
    }

    #[must_use]
    pub fn get(&self, key: &str) -> Option<&str> {
        self.pairs
            .iter()
            .find(|(name, _)| name == key)
            .map(|(_, value)| value.as_str())
    }

    #[must_use]
    pub fn value(&self, key: &str, default: &'static str) -> String {
        self.get(key).unwrap_or(default).to_string()
    }

    /// Parsed numeric query value with a default for missing/invalid input.
    #[must_use]
    pub fn number(&self, key: &str, default: f64) -> f64 {
        self.get(key)
            .and_then(|value| value.trim().parse::<f64>().ok())
            .filter(|value| value.is_finite())
            .unwrap_or(default)
    }

    #[must_use]
    pub fn has(&self, key: &str) -> bool {
        self.get(key).is_some()
    }

    #[must_use]
    pub fn pairs(&self) -> &[(String, String)] {
        &self.pairs
    }

    #[must_use]
    pub fn to_map(&self) -> BTreeMap<String, String> {
        self.pairs.iter().cloned().collect()
    }
}

/// Percent-decodes a query component.
#[must_use]
pub fn decode(value: &str) -> String {
    let bytes = value.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        match bytes[index] {
            b'+' => {
                out.push(b' ');
                index += 1;
            }
            b'%' if index + 2 < bytes.len() => {
                let hex = std::str::from_utf8(&bytes[index + 1..index + 3]).unwrap_or("");
                match u8::from_str_radix(hex, 16) {
                    Ok(byte) => {
                        out.push(byte);
                        index += 3;
                    }
                    Err(_) => {
                        out.push(b'%');
                        index += 1;
                    }
                }
            }
            byte => {
                out.push(byte);
                index += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Percent-encodes a query component, leaving RFC 3986 unreserved characters
/// untouched (matching `URLSearchParams#toString`).
#[must_use]
pub fn encode(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for byte in value.bytes() {
        match byte {
            b'A'..=b'Z'
            | b'a'..=b'z'
            | b'0'..=b'9'
            | b'-'
            | b'_'
            | b'.'
            | b'!'
            | b'~'
            | b'*'
            | b'\''
            | b'('
            | b')' => out.push(byte as char),
            b' ' => out.push('+'),
            byte => out.push_str(&format!("%{byte:02X}")),
        }
    }
    out
}

/// Serialises parameters in insertion order, skipping empty values.
#[must_use]
pub fn serialize(pairs: &[(&str, String)]) -> String {
    pairs
        .iter()
        .filter(|(_, value)| !value.is_empty())
        .map(|(key, value)| format!("{}={}", encode(key), encode(value)))
        .collect::<Vec<_>>()
        .join("&")
}

#[cfg(test)]
mod tests {
    use super::{Query, decode, encode, serialize};

    #[test]
    fn parses_and_decodes_parameters() {
        let query = Query::parse("?q=warm+homes&location=Kokapet&empty=&flag");
        assert_eq!(query.get("q"), Some("warm homes"));
        assert_eq!(query.get("location"), Some("Kokapet"));
        assert_eq!(query.get("empty"), Some(""));
        assert_eq!(query.get("flag"), Some(""));
        assert_eq!(query.get("missing"), None);
        assert_eq!(query.value("sort", "featured"), "featured");
    }

    #[test]
    fn round_trips_encoded_values() {
        for value in ["2 BHK", "₹2.85 Cr", "Kokapet, Hyderabad", "a&b=c", "100%"] {
            assert_eq!(decode(&encode(value)), value);
        }
        assert_eq!(encode("a b"), "a+b");
        assert_eq!(
            serialize(&[("q", "a b".to_string()), ("skip", String::new())]),
            "q=a+b"
        );
    }

    #[test]
    fn keeps_first_value_like_urlsearchparams() {
        let query = Query::parse("a=1&a=2");
        assert_eq!(query.get("a"), Some("1"));
        assert_eq!(query.pairs().len(), 2);
    }
}
