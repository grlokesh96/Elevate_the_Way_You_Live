//! Minimal dependency-free HTTP/1.1 transport.
//!
//! The reference deployment relies on the Next.js server; the Rust rebuild
//! owns the socket as well. This module deliberately implements only what the
//! application needs (one request per connection, no chunked uploads, a hard
//! body limit) and is fenced off from page logic in `elevora-web`.

use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpStream;

/// Largest accepted request body.
pub const MAX_BODY_BYTES: usize = 256 * 1024;
/// Largest accepted request line + headers.
const MAX_HEAD_BYTES: usize = 32 * 1024;

/// Parsed request head plus body.
pub struct ParsedRequest {
    pub method: String,
    pub target: String,
    pub path: String,
    pub query: String,
    pub headers: Vec<(String, String)>,
    pub body: Vec<u8>,
}

impl ParsedRequest {
    #[must_use]
    pub fn header(&self, name: &str) -> String {
        self.headers
            .iter()
            .find(|(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.clone())
            .unwrap_or_default()
    }

    #[must_use]
    pub fn host(&self) -> String {
        let host = self.header("host");
        if host.is_empty() {
            "localhost".to_string()
        } else {
            host
        }
    }
}

/// Reads and parses one request. Returns `Ok(None)` for an empty connection.
///
/// # Errors
/// Returns a message when the request is malformed or exceeds limits.
pub fn read_request(stream: &TcpStream) -> Result<Option<ParsedRequest>, String> {
    let mut reader = BufReader::new(stream);
    let mut head_bytes = Vec::new();
    loop {
        let mut line = Vec::new();
        let read = reader
            .read_until(b'\n', &mut line)
            .map_err(|error| error.to_string())?;
        if read == 0 {
            return Ok(None);
        }
        head_bytes.extend_from_slice(&line);
        if head_bytes.len() > MAX_HEAD_BYTES {
            return Err("request head too large".to_string());
        }
        if line == b"\r\n" || line == b"\n" {
            break;
        }
    }

    let head = String::from_utf8_lossy(&head_bytes);
    let mut lines = head.lines();
    let start = lines.next().ok_or("missing request line")?;
    let mut parts = start.split_whitespace();
    let method = parts.next().unwrap_or_default().to_uppercase();
    let target = parts.next().unwrap_or("/").to_string();
    let (path, query) = target
        .split_once('?')
        .map_or((target.clone(), String::new()), |(path, query)| {
            (path.to_string(), query.to_string())
        });

    let mut headers = Vec::new();
    for line in lines {
        if line.is_empty() {
            break;
        }
        if let Some((name, value)) = line.split_once(':') {
            headers.push((name.trim().to_string(), value.trim().to_string()));
        }
    }

    let length = headers
        .iter()
        .find(|(key, _)| key.eq_ignore_ascii_case("content-length"))
        .and_then(|(_, value)| value.parse::<usize>().ok())
        .unwrap_or(0);
    if length > MAX_BODY_BYTES {
        return Err("request body too large".to_string());
    }
    let mut body = vec![0_u8; length];
    if length > 0 {
        reader
            .read_exact(&mut body)
            .map_err(|error| error.to_string())?;
    }

    Ok(Some(ParsedRequest {
        method,
        target,
        path,
        query,
        headers,
        body,
    }))
}

/// Writes a complete response with the shared security headers.
///
/// # Errors
/// Returns an I/O error when the client disconnects.
pub fn write_response(
    mut stream: &TcpStream,
    status: u16,
    content_type: &str,
    headers: &[(String, String)],
    body: &[u8],
    head_only: bool,
    policy: &SecurityPolicy,
) -> std::io::Result<()> {
    let mut response = Vec::with_capacity(body.len() + 512);
    response.extend_from_slice(
        format!(
            "HTTP/1.1 {status} {reason}\r\nContent-Length: {length}\r\nContent-Type: {content_type}\r\n",
            reason = reason(status),
            length = body.len()
        )
        .as_bytes(),
    );
    for (name, value) in headers {
        response.extend_from_slice(format!("{name}: {value}\r\n").as_bytes());
    }
    for (name, value) in policy.headers() {
        response.extend_from_slice(format!("{name}: {value}\r\n").as_bytes());
    }
    response.extend_from_slice(b"Connection: close\r\n\r\n");
    if !head_only {
        response.extend_from_slice(body);
    }
    stream.write_all(&response)?;
    stream.flush()
}

/// Framing and hardening policy applied to every response.
///
/// The default matches the reference baseline: not framable by anyone else.
/// A remote preview (or any other embedding shell) is a different origin, so
/// it needs an explicit allow-list; when one is configured `X-Frame-Options`
/// is omitted, because that header cannot express a list and would override
/// the CSP allow-list in older browsers.
#[derive(Debug, Clone, Default)]
pub struct SecurityPolicy {
    /// Space-separated CSP source list for `frame-ancestors`, e.g.
    /// `https://*.e2b.app`. `None` keeps `'self'` + `X-Frame-Options`.
    /// The special value `*` drops the directive entirely so any shell can
    /// embed the site — preview environments only.
    pub frame_ancestors: Option<String>,
}

impl SecurityPolicy {
    /// Headers sent on every response.
    #[must_use]
    pub fn headers(&self) -> Vec<(String, String)> {
        let base = [
            ("X-Content-Type-Options", "nosniff"),
            ("Referrer-Policy", "strict-origin-when-cross-origin"),
            ("Permissions-Policy", "camera=(), microphone=()"),
            ("Cross-Origin-Opener-Policy", "same-origin"),
        ];
        let mut headers: Vec<(String, String)> = base
            .iter()
            .map(|(name, value)| ((*name).to_string(), (*value).to_string()))
            .collect();
        let allowed = self
            .frame_ancestors
            .as_deref()
            .map(str::trim)
            .filter(|list| !list.is_empty());
        // `*` is the "any embedding shell" escape hatch: no directive, no XFO.
        let framed_by = match allowed {
            Some("*") => None,
            Some(list) => Some(list),
            None => Some("'self'"),
        };
        if framed_by == Some("'self'") {
            headers.push(("X-Frame-Options".to_string(), "SAMEORIGIN".to_string()));
        }
        let frame_ancestors = match framed_by {
            Some(list) => format!("; frame-ancestors {list}"),
            None => String::new(),
        };
        headers.push((
            "Content-Security-Policy".to_string(),
            format!(
                "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'{frame_ancestors}; base-uri 'self'; form-action 'self'"
            ),
        ));
        headers
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        201 => "Created",
        204 => "No Content",
        303 => "See Other",
        304 => "Not Modified",
        400 => "Bad Request",
        401 => "Unauthorized",
        403 => "Forbidden",
        404 => "Not Found",
        405 => "Method Not Allowed",
        413 => "Payload Too Large",
        500 => "Internal Server Error",
        503 => "Service Unavailable",
        _ => "OK",
    }
}

/// Guess a content type from a file extension.
#[must_use]
pub fn content_type_for(path: &str) -> &'static str {
    match path
        .rsplit('.')
        .next()
        .unwrap_or_default()
        .to_ascii_lowercase()
        .as_str()
    {
        "css" => "text/css; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "json" | "webmanifest" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "avif" => "image/avif",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "pdf" => "application/pdf",
        "txt" | "csv" => "text/plain; charset=utf-8",
        "xml" => "application/xml; charset=utf-8",
        _ => "application/octet-stream",
    }
}

/// Percent-decodes a form value (`+` becomes a space).
#[must_use]
pub fn decode_form_value(raw: &str) -> String {
    let replaced = raw.replace('+', " ");
    let bytes = replaced.as_bytes();
    let mut output = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        if bytes[index] == b'%' && index + 2 < bytes.len() {
            let hex = &replaced[index + 1..index + 3];
            if let Ok(value) = u8::from_str_radix(hex, 16) {
                output.push(value);
                index += 3;
                continue;
            }
        }
        output.push(bytes[index]);
        index += 1;
    }
    String::from_utf8_lossy(&output).to_string()
}

/// Parses `application/x-www-form-urlencoded` bodies.
#[must_use]
pub fn parse_form(body: &[u8]) -> Vec<(String, String)> {
    let text = String::from_utf8_lossy(body);
    text.split('&')
        .filter(|pair| !pair.is_empty())
        .map(|pair| {
            let (key, value) = pair.split_once('=').unwrap_or((pair, ""));
            (decode_form_value(key), decode_form_value(value))
        })
        .collect()
}

/// Rejects traversal attempts and returns a safe relative path.
#[must_use]
pub fn safe_relative_path(path: &str) -> Option<String> {
    let decoded = decode_form_value(path);
    if decoded.contains("..") || decoded.contains('\0') || decoded.contains('\\') {
        return None;
    }
    let trimmed = decoded.trim_start_matches('/');
    if trimmed.is_empty() {
        return None;
    }
    Some(trimmed.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn framing_defaults_to_same_origin() {
        let headers = SecurityPolicy::default().headers();
        let names: Vec<&str> = headers.iter().map(|(name, _)| name.as_str()).collect();
        assert!(names.contains(&"X-Frame-Options"));
        let csp = headers
            .iter()
            .find(|(name, _)| name == "Content-Security-Policy")
            .map(|(_, value)| value.as_str())
            .unwrap();
        assert!(csp.contains("frame-ancestors 'self'"));
    }

    #[test]
    fn framing_allow_list_drops_x_frame_options() {
        let policy = SecurityPolicy {
            frame_ancestors: Some("https://*.e2b.app".to_string()),
        };
        let headers = policy.headers();
        assert!(!headers.iter().any(|(name, _)| name == "X-Frame-Options"));
        let csp = headers
            .iter()
            .find(|(name, _)| name == "Content-Security-Policy")
            .map(|(_, value)| value.as_str())
            .unwrap();
        assert!(csp.contains("frame-ancestors https://*.e2b.app"));
        assert!(!csp.contains("frame-ancestors 'self'"));
    }

    #[test]
    fn star_disables_framing_restrictions() {
        let policy = SecurityPolicy {
            frame_ancestors: Some("*".to_string()),
        };
        let headers = policy.headers();
        assert!(!headers.iter().any(|(name, _)| name == "X-Frame-Options"));
        let csp = headers
            .iter()
            .find(|(name, _)| name == "Content-Security-Policy")
            .map(|(_, value)| value.as_str())
            .unwrap();
        assert!(!csp.contains("frame-ancestors"));
        assert!(csp.contains("default-src 'self'"));
        assert!(csp.contains("script-src 'self'"));
    }

    #[test]
    fn blank_allow_list_falls_back_to_strict() {
        let policy = SecurityPolicy {
            frame_ancestors: Some("   ".to_string()),
        };
        let headers = policy.headers();
        assert!(headers.iter().any(|(name, _)| name == "X-Frame-Options"));
    }

    #[test]
    fn decodes_form_values() {
        assert_eq!(decode_form_value("hello+world%21"), "hello world!");
        assert_eq!(
            decode_form_value("next=%2Fdashboard%3Fx%3D1"),
            "next=/dashboard?x=1"
        );
    }

    #[test]
    fn parses_urlencoded_bodies() {
        let form = parse_form(b"email=a%40b.example&password=secret&empty=");
        assert_eq!(form[0], ("email".to_string(), "a@b.example".to_string()));
        assert_eq!(form[1], ("password".to_string(), "secret".to_string()));
        assert_eq!(form[2], ("empty".to_string(), String::new()));
    }

    #[test]
    fn blocks_path_traversal() {
        assert!(safe_relative_path("/images/../etc/passwd").is_none());
        assert!(safe_relative_path("/%2e%2e/secret").is_none());
        assert!(safe_relative_path("/").is_none());
        assert_eq!(
            safe_relative_path("/images/hero-elevora.jpg").as_deref(),
            Some("images/hero-elevora.jpg")
        );
    }

    #[test]
    fn maps_content_types() {
        assert_eq!(
            content_type_for("/static/css/elevora.css"),
            "text/css; charset=utf-8"
        );
        assert_eq!(content_type_for("/font.woff2"), "font/woff2");
        assert_eq!(content_type_for("/brochure.pdf"), "application/pdf");
        assert_eq!(content_type_for("/unknown.bin"), "application/octet-stream");
    }
}
