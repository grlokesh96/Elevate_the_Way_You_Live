//! Request-scoped rendering context shared by every page.

use elevora_core::auth::{Profile, Session, UserRole};
use elevora_core::catalog::catalog;
use elevora_core::json::Value;
use elevora_core::query::Query;
use elevora_core::store::Overlay;

/// Everything a page needs from the server, without touching globals.
/// Stand-in secret for `Ctx::bare` (unit tests and previews only).
pub const TEST_SESSION_SECRET: &str = "elevora-test-session-secret";

pub struct Ctx<'a> {
    pub path: String,
    pub raw_query: String,
    pub query: Query,
    pub session: Option<Session>,
    pub profile: Option<Profile>,
    pub overlay: &'a Overlay,
    /// Account wishlist ids (empty for guests, who keep theirs in the browser).
    pub wishlist: &'a [String],
    /// Account comparison ids (capped at four).
    pub compare: &'a [String],
    pub nonce: String,
    /// Secret used to sign session cookies. Never rendered.
    pub session_secret: &'a str,
}

impl<'a> Ctx<'a> {
    /// Minimal context for previews and tests: no account collections.
    #[must_use]
    pub fn bare(
        path: impl Into<String>,
        raw_query: impl Into<String>,
        overlay: &'a Overlay,
        nonce: impl Into<String>,
    ) -> Self {
        let raw_query = raw_query.into();
        Self {
            path: path.into(),
            query: Query::parse(&raw_query),
            raw_query,
            session: None,
            profile: None,
            overlay,
            wishlist: &[],
            compare: &[],
            nonce: nonce.into(),
            session_secret: TEST_SESSION_SECRET,
        }
    }

    #[must_use]
    pub fn signed_in(&self) -> bool {
        self.session.is_some()
    }

    #[must_use]
    pub fn is_admin(&self) -> bool {
        self.profile
            .as_ref()
            .is_some_and(|profile| profile.role == UserRole::Admin)
    }

    #[must_use]
    pub fn display_name(&self) -> String {
        self.profile.as_ref().map_or_else(
            || "Resident".to_string(),
            |profile| profile.full_name.clone(),
        )
    }

    /// Effective listing field with admin overrides applied.
    #[must_use]
    pub fn listing_string(&self, listing_id: &str, field: &str, default: &str) -> String {
        self.overlay.listing_string(listing_id, field, default)
    }

    #[must_use]
    pub fn listing_number(&self, listing_id: &str, field: &str, default: f64) -> f64 {
        self.overlay.listing_number(listing_id, field, default)
    }

    #[must_use]
    pub fn project_string(&self, project_id: &str, field: &str, default: &str) -> String {
        self.overlay.project_string(project_id, field, default)
    }

    /// Editorial content override (`None` falls back to the fixture).
    #[must_use]
    pub fn content(&self, key: &str) -> Option<String> {
        self.overlay
            .content(key)
            .and_then(Value::as_str)
            .map(ToString::to_string)
    }
}

/// A rendered page ready for the HTTP layer.
pub struct Page {
    pub status: u16,
    pub title: String,
    pub description: String,
    pub body: String,
    pub canonical: String,
    pub robots: String,
}

impl Page {
    #[must_use]
    pub fn new(title: impl Into<String>, description: impl Into<String>, body: String) -> Self {
        Self {
            status: 200,
            title: title.into(),
            description: description.into(),
            canonical: String::new(),
            robots: "index,follow".to_string(),
            body,
        }
    }

    #[must_use]
    pub fn with_status(mut self, status: u16) -> Self {
        self.status = status;
        self
    }

    #[must_use]
    pub fn with_canonical(mut self, path: &str) -> Self {
        self.canonical = path.to_string();
        self
    }

    #[must_use]
    pub fn no_index(mut self) -> Self {
        self.robots = "noindex,nofollow".to_string();
        self
    }
}

/// Site name used in `<title>` templates.
#[must_use]
pub fn site_name() -> String {
    catalog().site().s("name").to_string()
}

/// `%s · Elevora` title template from the reference root layout.
#[must_use]
pub fn title_with_site(title: &str) -> String {
    if title.contains("Elevora") {
        title.to_string()
    } else {
        format!("{title} · {}", site_name())
    }
}
