//! Minimal dependency-free JSON value, parser and serialiser.
//!
//! The rebuild runs without third-party crates because this sandbox has no
//! crates.io access (see `docs/rust/architecture.md`). The parser is strict
//! RFC 8259 JSON and round-trips the fixtures exported from the TypeScript
//! reference implementation.

use std::fmt::Write as _;

/// A JSON value. Object member order is preserved.
#[derive(Clone, Debug, PartialEq)]
pub enum Value {
    Null,
    Bool(bool),
    Num(f64),
    Str(String),
    Arr(Vec<Value>),
    Obj(Vec<(String, Value)>),
}

impl Value {
    #[must_use]
    pub fn str(value: impl Into<String>) -> Self {
        Self::Str(value.into())
    }

    #[must_use]
    pub fn num(value: impl Into<f64>) -> Self {
        Self::Num(value.into())
    }

    #[must_use]
    pub fn int(value: i64) -> Self {
        Self::Num(value as f64)
    }

    #[must_use]
    pub fn obj(pairs: Vec<(&str, Self)>) -> Self {
        Self::Obj(
            pairs
                .into_iter()
                .map(|(key, value)| (key.to_string(), value))
                .collect(),
        )
    }

    /// Appends an object member, converting a non-object into a fresh object.
    #[must_use]
    pub fn with(mut self, key: &str, value: Self) -> Self {
        match &mut self {
            Self::Obj(pairs) => {
                if let Some(existing) = pairs.iter_mut().find(|(name, _)| name == key) {
                    existing.1 = value;
                } else {
                    pairs.push((key.to_string(), value));
                }
            }
            _ => {
                self = Self::Obj(vec![(key.to_string(), value)]);
            }
        }
        self
    }

    #[must_use]
    pub fn arr(items: impl IntoIterator<Item = Self>) -> Self {
        Self::Arr(items.into_iter().collect())
    }

    #[must_use]
    pub fn get(&self, key: &str) -> Option<&Self> {
        match self {
            Self::Obj(pairs) => pairs
                .iter()
                .find(|(name, _)| name == key)
                .map(|(_, value)| value),
            _ => None,
        }
    }

    #[must_use]
    pub fn at(&self, index: usize) -> Option<&Self> {
        match self {
            Self::Arr(items) => items.get(index),
            _ => None,
        }
    }

    #[must_use]
    pub fn as_str(&self) -> Option<&str> {
        match self {
            Self::Str(value) => Some(value),
            _ => None,
        }
    }

    #[must_use]
    pub fn as_f64(&self) -> Option<f64> {
        match self {
            Self::Num(value) => Some(*value),
            _ => None,
        }
    }

    #[must_use]
    pub fn as_i64(&self) -> Option<i64> {
        self.as_f64().map(|value| value.round() as i64)
    }

    #[must_use]
    pub fn as_bool(&self) -> Option<bool> {
        match self {
            Self::Bool(value) => Some(*value),
            _ => None,
        }
    }

    #[must_use]
    pub fn as_obj(&self) -> Option<&Vec<(String, Self)>> {
        match self {
            Self::Obj(pairs) => Some(pairs),
            _ => None,
        }
    }

    pub fn as_arr(&self) -> Option<&Vec<Self>> {
        match self {
            Self::Arr(items) => Some(items),
            _ => None,
        }
    }

    #[must_use]
    pub fn is_null(&self) -> bool {
        matches!(self, Self::Null)
    }

    /// Convenience accessors used by the catalogue views.
    #[must_use]
    pub fn s(&self, key: &str) -> &str {
        self.get(key).and_then(Self::as_str).unwrap_or("")
    }

    #[must_use]
    pub fn n(&self, key: &str) -> f64 {
        self.get(key).and_then(Self::as_f64).unwrap_or(0.0)
    }

    #[must_use]
    pub fn i(&self, key: &str) -> i64 {
        self.get(key).and_then(Self::as_i64).unwrap_or(0)
    }

    #[must_use]
    pub fn b(&self, key: &str) -> bool {
        self.get(key).and_then(Self::as_bool).unwrap_or(false)
    }

    #[must_use]
    pub fn list(&self, key: &str) -> &[Self] {
        self.get(key)
            .and_then(Self::as_arr)
            .map_or(&[], std::vec::Vec::as_slice)
    }

    #[must_use]
    pub fn to_json(&self) -> String {
        let mut out = String::new();
        self.write_json(&mut out);
        out
    }

    fn write_json(&self, out: &mut String) {
        match self {
            Self::Null => out.push_str("null"),
            Self::Bool(true) => out.push_str("true"),
            Self::Bool(false) => out.push_str("false"),
            Self::Num(value) => out.push_str(&format_number(*value)),
            Self::Str(value) => write_string(value, out),
            Self::Arr(items) => {
                out.push('[');
                for (index, item) in items.iter().enumerate() {
                    if index > 0 {
                        out.push(',');
                    }
                    item.write_json(out);
                }
                out.push(']');
            }
            Self::Obj(pairs) => {
                out.push('{');
                for (index, (key, value)) in pairs.iter().enumerate() {
                    if index > 0 {
                        out.push(',');
                    }
                    write_string(key, out);
                    out.push(':');
                    value.write_json(out);
                }
                out.push('}');
            }
        }
    }
}

/// Formats a number the way JavaScript's `JSON.stringify` does for finite
/// values: integers without a fractional part, everything else shortest-round
/// trip.
#[must_use]
pub fn format_number(value: f64) -> String {
    if value.is_nan() || value.is_infinite() {
        return "null".to_string();
    }
    if value == value.trunc() && value.abs() < 1e15 {
        return format!("{}", value as i64);
    }
    let mut text = format!("{value}");
    if !text.contains('.') && !text.contains('e') && !text.contains('E') {
        text.push_str(".0");
    }
    text
}

fn write_string(value: &str, out: &mut String) {
    out.push('"');
    for character in value.chars() {
        match character {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            '\u{08}' => out.push_str("\\b"),
            '\u{0c}' => out.push_str("\\f"),
            character if (character as u32) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", character as u32);
            }
            character => out.push(character),
        }
    }
    out.push('"');
}

/// Parses a JSON document.
///
/// # Errors
/// Returns a message with the byte offset when the document is malformed.
pub fn parse(input: &str) -> Result<Value, String> {
    let bytes = input.as_bytes();
    let mut index = 0;
    let value = parse_value(bytes, &mut index)?;
    skip_whitespace(bytes, &mut index);
    if index != bytes.len() {
        return Err(format!("trailing characters at byte {index}"));
    }
    Ok(value)
}

fn skip_whitespace(bytes: &[u8], index: &mut usize) {
    while *index < bytes.len() && matches!(bytes[*index], b' ' | b'\n' | b'\r' | b'\t') {
        *index += 1;
    }
}

fn parse_value(bytes: &[u8], index: &mut usize) -> Result<Value, String> {
    skip_whitespace(bytes, index);
    let Some(&byte) = bytes.get(*index) else {
        return Err("unexpected end of input".to_string());
    };
    match byte {
        b'{' => parse_object(bytes, index),
        b'[' => parse_array(bytes, index),
        b'"' => Ok(Value::Str(parse_string(bytes, index)?)),
        b't' => expect_literal(bytes, index, "true", Value::Bool(true)),
        b'f' => expect_literal(bytes, index, "false", Value::Bool(false)),
        b'n' => expect_literal(bytes, index, "null", Value::Null),
        _ => parse_number(bytes, index),
    }
}

fn expect_literal(
    bytes: &[u8],
    index: &mut usize,
    text: &str,
    value: Value,
) -> Result<Value, String> {
    if bytes[*index..].starts_with(text.as_bytes()) {
        *index += text.len();
        Ok(value)
    } else {
        Err(format!("invalid literal at byte {index}"))
    }
}

fn parse_object(bytes: &[u8], index: &mut usize) -> Result<Value, String> {
    *index += 1;
    let mut pairs = Vec::new();
    skip_whitespace(bytes, index);
    if bytes.get(*index) == Some(&b'}') {
        *index += 1;
        return Ok(Value::Obj(pairs));
    }
    loop {
        skip_whitespace(bytes, index);
        if bytes.get(*index) != Some(&b'"') {
            return Err(format!("expected object key at byte {index}"));
        }
        let key = parse_string(bytes, index)?;
        skip_whitespace(bytes, index);
        if bytes.get(*index) != Some(&b':') {
            return Err(format!("expected ':' at byte {index}"));
        }
        *index += 1;
        let value = parse_value(bytes, index)?;
        pairs.push((key, value));
        skip_whitespace(bytes, index);
        match bytes.get(*index) {
            Some(b',') => *index += 1,
            Some(b'}') => {
                *index += 1;
                return Ok(Value::Obj(pairs));
            }
            _ => return Err(format!("expected ',' or '}}' at byte {index}")),
        }
    }
}

fn parse_array(bytes: &[u8], index: &mut usize) -> Result<Value, String> {
    *index += 1;
    let mut items = Vec::new();
    skip_whitespace(bytes, index);
    if bytes.get(*index) == Some(&b']') {
        *index += 1;
        return Ok(Value::Arr(items));
    }
    loop {
        items.push(parse_value(bytes, index)?);
        skip_whitespace(bytes, index);
        match bytes.get(*index) {
            Some(b',') => *index += 1,
            Some(b']') => {
                *index += 1;
                return Ok(Value::Arr(items));
            }
            _ => return Err(format!("expected ',' or ']' at byte {index}")),
        }
    }
}

fn parse_string(bytes: &[u8], index: &mut usize) -> Result<String, String> {
    *index += 1;
    let mut out = String::new();
    loop {
        let Some(&byte) = bytes.get(*index) else {
            return Err("unterminated string".to_string());
        };
        match byte {
            b'"' => {
                *index += 1;
                return Ok(out);
            }
            b'\\' => {
                *index += 1;
                let Some(&escape) = bytes.get(*index) else {
                    return Err("unterminated escape".to_string());
                };
                *index += 1;
                match escape {
                    b'"' => out.push('"'),
                    b'\\' => out.push('\\'),
                    b'/' => out.push('/'),
                    b'b' => out.push('\u{08}'),
                    b'f' => out.push('\u{0c}'),
                    b'n' => out.push('\n'),
                    b'r' => out.push('\r'),
                    b't' => out.push('\t'),
                    b'u' => {
                        let hex = bytes
                            .get(*index..*index + 4)
                            .ok_or("truncated unicode escape")?;
                        let text =
                            std::str::from_utf8(hex).map_err(|_| "invalid unicode escape")?;
                        let code =
                            u32::from_str_radix(text, 16).map_err(|_| "invalid unicode escape")?;
                        *index += 4;
                        let character = char::from_u32(code).ok_or("invalid unicode scalar")?;
                        out.push(character);
                    }
                    _ => return Err(format!("invalid escape at byte {index}")),
                }
            }
            _ => {
                let start = *index;
                let width = utf8_width(byte);
                *index += width;
                let slice = bytes.get(start..*index).ok_or("truncated utf-8")?;
                out.push_str(std::str::from_utf8(slice).map_err(|_| "invalid utf-8")?);
            }
        }
    }
}

fn utf8_width(byte: u8) -> usize {
    if byte < 0x80 {
        1
    } else if byte >> 5 == 0b110 {
        2
    } else if byte >> 4 == 0b1110 {
        3
    } else {
        4
    }
}

fn parse_number(bytes: &[u8], index: &mut usize) -> Result<Value, String> {
    let start = *index;
    if bytes.get(*index) == Some(&b'-') {
        *index += 1;
    }
    while matches!(
        bytes.get(*index),
        Some(b'0'..=b'9' | b'.' | b'e' | b'E' | b'+' | b'-')
    ) {
        *index += 1;
    }
    let text = std::str::from_utf8(bytes.get(start..*index).ok_or("truncated number")?)
        .map_err(|_| "invalid number")?;
    if text.is_empty() {
        return Err(format!("unexpected token at byte {start}"));
    }
    text.parse::<f64>()
        .map(Value::Num)
        .map_err(|_| format!("invalid number at byte {start}"))
}

#[cfg(test)]
mod tests {
    use super::{Value, parse};

    #[test]
    fn parses_and_round_trips_nested_documents() {
        let document = r#"{"a":[1,2.5,true,null,"x\u00e9"],"b":{"c":"\n"}}"#;
        let value = parse(document).expect("fixture parses");
        assert_eq!(value.s("b"), "");
        assert_eq!(value.list("a").first().and_then(Value::as_i64), Some(1));
        let expected = "{\"a\":[1,2.5,true,null,\"xé\"],\"b\":{\"c\":\"\\n\"}}";
        assert_eq!(value.to_json(), expected);
    }

    #[test]
    fn rejects_trailing_content() {
        assert!(parse("{} {}").is_err());
        assert!(parse("{\"a\":}").is_err());
    }

    #[test]
    fn formats_integers_without_a_fraction() {
        assert_eq!(Value::Num(2_140.0).to_json(), "2140");
        assert_eq!(Value::Num(0.5).to_json(), "0.5");
    }
}
