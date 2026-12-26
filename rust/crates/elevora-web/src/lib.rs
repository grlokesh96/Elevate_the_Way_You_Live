//! Elevora web layer: server-rendered HTML, routing and progressive enhancement.
//!
//! The crate is transport-agnostic. `elevora-server` owns the socket, cookies
//! and body parsing; everything about *what* the user sees and *what is allowed*
//! lives here and in `elevora-core`. See `docs/rust/architecture.md`.

pub mod cards;
pub mod context;
pub mod document;
pub mod html;
pub mod map;
pub mod pages;
pub mod router;
pub mod ui;

/// Current Kolkata year, used for the footer copyright line.
#[must_use]
pub fn year_now() -> i32 {
    let epoch = elevora_core::time::now_epoch_seconds();
    let date = elevora_core::time::kolkata_date_string(epoch);
    elevora_core::time::parse_date(&date).map_or(2026, |(year, _, _)| year as i32)
}
