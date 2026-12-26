//! Elevora HTTP server.
//!
//! Responsibilities are deliberately narrow: listen, parse, serve static files
//! from the repository, and delegate every page, mutation and API response to
//! `elevora_web::router`. There is no framework runtime and no database driver
//! in this binary; see `docs/rust/architecture.md`.

mod http;

use std::io::Write;
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, Instant};

use elevora_core::json::{self, Value};
use elevora_core::store::Store;
use elevora_core::time::now_epoch_seconds;
use elevora_web::router::{self, Request, Response, ServerInfo};

/// Runtime configuration, all from the environment with demo-safe defaults.
struct Config {
    port: u16,
    environment: String,
    data_dir: PathBuf,
    public_dir: PathBuf,
    static_dir: PathBuf,
    database: String,
    frame_ancestors: Option<String>,
}

impl Config {
    /// Hardening policy for this process: strict unless a preview shell was
    /// explicitly allow-listed through `ELEVORA_FRAME_ANCESTORS`.
    fn security(&self) -> http::SecurityPolicy {
        http::SecurityPolicy {
            frame_ancestors: self.frame_ancestors.clone(),
        }
    }

    fn from_env() -> Self {
        // `rust/` is the workspace root; the repository root is its parent. That
        // path is baked in at compile time, so it is only a *default*: when the
        // binary is deployed elsewhere (no `public/` next to it) fall back to the
        // working directory, which is the documented deployment layout.
        let baked_root = Path::new(env!("CARGO_MANIFEST_DIR"))
            .ancestors()
            .nth(3)
            .map_or_else(|| PathBuf::from("."), Path::to_path_buf);
        let root = std::env::var("ELEVORA_ROOT")
            .map(PathBuf::from)
            .unwrap_or_else(|_| {
                if baked_root.join("public").is_dir() {
                    baked_root
                } else {
                    std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
                }
            });
        // Assets are read from disk at runtime, so resolve both roots to absolute
        // paths: the traversal guard compares canonical paths.
        let public_dir = absolute(
            std::env::var("ELEVORA_PUBLIC_DIR").map_or_else(|_| root.join("public"), PathBuf::from),
        );
        let static_dir = absolute(std::env::var("ELEVORA_STATIC_DIR").map_or_else(
            |_| {
                let in_tree = root.join("rust/crates/elevora-web/static");
                if in_tree.is_dir() {
                    in_tree
                } else {
                    root.join("static")
                }
            },
            PathBuf::from,
        ));
        let database = if std::env::var("DATABASE_URL").is_ok() {
            "configured".to_string()
        } else {
            "unavailable".to_string()
        };
        Self {
            port: std::env::var("PORT")
                .ok()
                .and_then(|value| value.parse().ok())
                .unwrap_or(3000),
            environment: std::env::var("ELEVORA_ENV").unwrap_or_else(|_| "production".to_string()),
            data_dir: std::env::var("ELEVORA_DATA_DIR")
                .map_or_else(|_| root.join(".elevora-data"), PathBuf::from),
            public_dir,
            static_dir,
            database,
            frame_ancestors: std::env::var("ELEVORA_FRAME_ANCESTORS")
                .ok()
                .filter(|value| !value.trim().is_empty()),
        }
    }
}

/// Secret that signs session cookies.
///
/// `ELEVORA_SESSION_SECRET` wins (multi-instance or secret-managed setups).
/// Otherwise a random secret is generated once and persisted next to the demo
/// store, so sessions survive restarts without anyone having to configure it.
fn session_secret(config: &Config) -> String {
    if let Ok(value) = std::env::var("ELEVORA_SESSION_SECRET") {
        let trimmed = value.trim();
        if !trimmed.is_empty() {
            return trimmed.to_string();
        }
    }
    let path = config.data_dir.join("session-secret");
    if let Ok(existing) = std::fs::read_to_string(&path) {
        let trimmed = existing.trim();
        if trimmed.len() >= 32 {
            return trimmed.to_string();
        }
    }
    let generated = elevora_core::auth::random_token(32);
    if std::fs::create_dir_all(&config.data_dir).is_err() {
        eprintln!("elevora: could not create {}", config.data_dir.display());
    }
    match std::fs::write(&path, format!("{generated}\n")) {
        Ok(()) => {
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                let _ = std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600));
            }
            println!("elevora session secret: generated {}", path.display());
        }
        Err(error) => eprintln!(
            "elevora: could not persist the session secret ({error}); sessions will not survive a restart"
        ),
    }
    generated
}

/// Absolute form of `path` when it exists, else the path as given.
fn absolute(path: PathBuf) -> PathBuf {
    Path::canonicalize(&path).unwrap_or(path)
}

fn main() {
    // Measured from entry to the listening socket: includes store seeding and
    // fixture parsing, excludes the OS dynamic loader.
    let boot = Instant::now();
    let config = Config::from_env();
    let store = match Store::open(&config.data_dir) {
        Ok(store) => Arc::new(store),
        Err(error) => {
            eprintln!(
                "elevora: could not open the local demo store at {}: {error}",
                config.data_dir.display()
            );
            std::process::exit(1);
        }
    };

    let address = format!("0.0.0.0:{}", config.port);
    let listener = match TcpListener::bind(&address) {
        Ok(listener) => listener,
        Err(error) => {
            eprintln!("elevora: cannot bind {address}: {error}");
            std::process::exit(1);
        }
    };

    let started_at = now_epoch_seconds();
    let info = Arc::new(ServerInfo {
        version: env!("CARGO_PKG_VERSION").to_string(),
        environment: config.environment.clone(),
        started_at,
        database: config.database.clone(),
        session_secret: session_secret(&config),
    });
    let config = Arc::new(config);
    let requests = Arc::new(AtomicU64::new(0));

    println!(
        "elevora startup: {} ms (entry to listening socket)",
        boot.elapsed().as_millis()
    );
    println!(
        "elevora listening on http://{address} (environment: {}, data: {}, database: {})",
        info.environment,
        config.data_dir.display(),
        info.database
    );
    match config.frame_ancestors.as_deref() {
        Some(list) => println!("elevora framing: allowed for {list} (X-Frame-Options omitted)"),
        None => println!("elevora framing: same-origin only"),
    }

    for stream in listener.incoming() {
        match stream {
            Ok(stream) => {
                let store = Arc::clone(&store);
                let info = Arc::clone(&info);
                let config = Arc::clone(&config);
                let requests = Arc::clone(&requests);
                std::thread::spawn(move || {
                    if let Err(error) = serve(&stream, &store, &info, &config) {
                        eprintln!("elevora: connection error: {error}");
                    }
                    requests.fetch_add(1, Ordering::Relaxed);
                });
            }
            Err(error) => eprintln!("elevora: accept error: {error}"),
        }
    }
}

fn serve(
    stream: &TcpStream,
    store: &Store,
    info: &ServerInfo,
    config: &Config,
) -> std::io::Result<()> {
    stream.set_read_timeout(Some(Duration::from_secs(15)))?;
    stream.set_write_timeout(Some(Duration::from_secs(30)))?;

    let parsed = match http::read_request(stream) {
        Ok(Some(parsed)) => parsed,
        Ok(None) => return Ok(()),
        Err(error) => {
            let body = branded_error(400, &error);
            return http::write_response(
                stream,
                400,
                "text/html; charset=utf-8",
                &[("cache-control".to_string(), "no-store".to_string())],
                body.as_bytes(),
                false,
                &config.security(),
            );
        }
    };

    let head_only = parsed.method == "HEAD";
    let method = if head_only {
        "GET"
    } else {
        parsed.method.as_str()
    };

    // Static assets: `/static/*` from the crate, everything else from `public/`.
    if method == "GET" {
        if let Some(response) = serve_static(&parsed.path, config) {
            let cache = if parsed.path.starts_with("/static/") {
                "public, max-age=31536000, immutable"
            } else {
                "public, max-age=3600"
            };
            return http::write_response(
                stream,
                response.0,
                response.1,
                &[("cache-control".to_string(), cache.to_string())],
                &response.2,
                head_only,
                &config.security(),
            );
        }
    }

    let json_body = if method == "POST"
        && parsed
            .header("content-type")
            .to_ascii_lowercase()
            .contains("application/json")
    {
        let text = String::from_utf8_lossy(&parsed.body).to_string();
        match json::parse(&text) {
            Ok(value) => Some(value),
            Err(error) => {
                let body = Value::obj(vec![
                    ("ok", Value::Bool(false)),
                    ("error", Value::str(format!("Invalid JSON: {error}"))),
                ])
                .to_json()
                .to_string();
                return http::write_response(
                    stream,
                    400,
                    "application/json; charset=utf-8",
                    &[("cache-control".to_string(), "no-store".to_string())],
                    body.as_bytes(),
                    head_only,
                    &config.security(),
                );
            }
        }
    } else {
        None
    };

    let mut form = if method == "POST" && json_body.is_none() {
        http::parse_form(&parsed.body)
    } else {
        Vec::new()
    };
    // The host doubles as the public base for canonical URLs on every request.
    form.push(("host".to_string(), parsed.host()));

    let request = Request {
        method,
        path: &parsed.path,
        raw_query: &parsed.query,
        cookie_header: &parsed.header("cookie"),
        form,
        json: json_body.as_ref(),
    };

    let started = Instant::now();
    let response = router::handle(&request, store, info);
    if std::env::var("ELEVORA_LOG").is_ok() {
        println!(
            "{} {} -> {} ({} ms)",
            method,
            parsed.target,
            response.status,
            started.elapsed().as_millis()
        );
    }
    http::write_response(
        stream,
        response.status,
        response.content_type,
        &response.headers,
        response.body.as_bytes(),
        head_only,
        &config.security(),
    )
}

/// Serves a static file when the path exists, else `None`.
fn serve_static(path: &str, config: &Config) -> Option<(u16, &'static str, Vec<u8>)> {
    if matches!(path, "/" | "/properties" | "/login" | "/api/health") {
        return None;
    }
    // Page routes are handled by the router; only file-looking paths are static.
    let looks_like_file = path
        .rsplit('/')
        .next()
        .is_some_and(|name| name.contains('.') && !name.starts_with('.'));
    if !looks_like_file && !path.starts_with("/static/") {
        return None;
    }
    let relative = http::safe_relative_path(path)?;
    let candidate = if let Some(rest) = relative.strip_prefix("static/") {
        // `/static/css/elevora.css` and `/static/js/elevora.js` are flat files in
        // the crate's static directory; `/static/fonts/*` mirrors the tree.
        let rest = rest
            .strip_prefix("css/")
            .or_else(|| rest.strip_prefix("js/"))
            .or_else(|| rest.strip_prefix("icons/"))
            .unwrap_or(rest);
        config.static_dir.join(rest)
    } else {
        config.public_dir.join(&relative)
    };
    let canonical_root = candidate
        .parent()
        .and_then(|parent| Path::canonicalize(parent).ok())
        .unwrap_or_else(|| config.public_dir.clone());
    if !canonical_root.starts_with(&config.public_dir)
        && !canonical_root.starts_with(&config.static_dir)
    {
        return None;
    }
    let candidate = if candidate.is_file() {
        candidate
    } else {
        // Root-level site files (`/icon.svg`) live with the crate static assets.
        let fallback = config.static_dir.join(&relative);
        if !fallback.is_file() {
            return None;
        }
        fallback
    };
    let bytes = std::fs::read(&candidate).ok()?;
    Some((200, http::content_type_for(path), bytes))
}

fn branded_error(status: u16, detail: &str) -> String {
    let page = elevora_web::pages::misc::error_page(status);
    format!(
        "<!DOCTYPE html><html lang=\"en-IN\"><head><meta charset=\"utf-8\" /><title>{}</title></head><body style=\"background:#f8f5ef;color:#0b0b0b;font-family:Inter,sans-serif\">{}</body></html>",
        page.title,
        page.body.replace(
            "Something went wrong on our side.",
            &format!("Something went wrong on our side. {detail}")
        )
    )
}

#[allow(dead_code)]
fn log_line(request: &Request<'_>, response: &Response) {
    println!("{} {} -> {}", request.method, request.path, response.status);
    let _ = std::io::stdout().flush();
}
