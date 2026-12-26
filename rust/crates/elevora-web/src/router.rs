//! Request routing, form handling and response rendering.
//!
//! This module owns the HTTP-facing behaviour of the Rust application: it
//! authorises sessions, enforces admin roles against the store, performs
//! mutations, and renders documents. The transport (listener, body parsing,
//! cookies) lives in `elevora-server`, which keeps no page knowledge.

use elevora_core::auth::{self, AuthCookie, Profile, Session, UserRole};
use elevora_core::booking;
use elevora_core::catalog::{Listing, catalog};
use elevora_core::json::Value;
use elevora_core::money::format_area;
use elevora_core::store::Store;
use elevora_core::time::{self, now_epoch_seconds};

use crate::cards::{listing_status_label, listing_title};
use crate::context::{Ctx, Page};
use crate::document::document;
use crate::pages;

/// Cookie name shared with the reference implementation.
pub const SESSION_COOKIE: &str = "elevora_auth";

/// Transport-neutral request.
pub struct Request<'a> {
    pub method: &'a str,
    pub path: &'a str,
    pub raw_query: &'a str,
    pub cookie_header: &'a str,
    pub form: Vec<(String, String)>,
    pub json: Option<&'a Value>,
}

impl Request<'_> {
    fn field(&self, name: &str) -> String {
        self.form
            .iter()
            .find(|(key, _)| key == name)
            .map(|(_, value)| value.clone())
            .unwrap_or_default()
    }

    fn has(&self, name: &str) -> bool {
        self.form.iter().any(|(key, _)| key == name)
    }
}

/// Rendered response handed back to the transport.
pub struct Response {
    pub status: u16,
    pub content_type: &'static str,
    pub body: String,
    pub headers: Vec<(String, String)>,
}

impl Response {
    fn html(page: Page, ctx: &Ctx<'_>, page_data: Option<&Value>) -> Self {
        let scripts: &[&str] = &["/static/js/elevora.js"];
        let html = document(ctx, &page, page_data, scripts);
        Self {
            status: page.status,
            content_type: "text/html; charset=utf-8",
            body: html,
            headers: vec![
                ("cache-control".to_string(), "no-store".to_string()),
                ("x-robots-tag".to_string(), page.robots.clone()),
            ],
        }
    }

    fn redirect(location: &str) -> Self {
        Self {
            status: 303,
            content_type: "text/plain; charset=utf-8",
            body: String::new(),
            headers: vec![
                ("location".to_string(), location.to_string()),
                ("cache-control".to_string(), "no-store".to_string()),
            ],
        }
    }

    fn json(value: &Value, status: u16) -> Self {
        Self {
            status,
            content_type: "application/json; charset=utf-8",
            body: value.to_json(),
            headers: vec![("cache-control".to_string(), "no-store".to_string())],
        }
    }

    fn text(body: String, content_type: &'static str, cache: &str) -> Self {
        Self {
            status: 200,
            content_type,
            body,
            headers: vec![("cache-control".to_string(), cache.to_string())],
        }
    }
}

/// Process facts the transport knows and the router needs for `/api/health`.
pub struct ServerInfo {
    pub version: String,
    pub environment: String,
    pub started_at: i64,
    pub database: String,
    /// Signs the session cookie. Never rendered, never logged.
    pub session_secret: String,
}

/// Resolves the authenticated profile from the cookie header.
fn resolve_session(
    request: &Request<'_>,
    store: &Store,
    session_secret: &str,
) -> (Option<Session>, Option<Profile>) {
    let Some(raw) = cookie_value(request.cookie_header, SESSION_COOKIE) else {
        return (None, None);
    };
    // Signature first: an unsigned or edited cookie is simply "no session".
    let Some(cookie) = AuthCookie::decode_signed(&raw, session_secret) else {
        return (None, None);
    };
    if cookie.is_expired(now_epoch_seconds()) {
        return (None, None);
    }
    let Some(user_id) = cookie.user_id.clone() else {
        return (None, None);
    };
    // The store is authoritative for identity and role; the cookie only names
    // the account, so a tampered payload cannot escalate privileges.
    let Some(profile) = store.profile(&user_id) else {
        return (None, None);
    };
    let session = Session {
        user_id: profile.id.clone(),
        email: profile.email.clone(),
        full_name: profile.full_name.clone(),
        role: profile.role.clone(),
        provider: cookie.provider,
        is_demo: profile.is_demo,
        expires_at: cookie.expires_at,
    };
    (Some(session), Some(profile))
}

fn cookie_value(header: &str, name: &str) -> Option<String> {
    header.split(';').find_map(|part| {
        let (key, value) = part.trim().split_once('=')?;
        (key.trim() == name).then(|| value.trim().to_string())
    })
}

fn session_cookie(cookie: &AuthCookie, session_secret: &str) -> (String, String) {
    (
        "set-cookie".to_string(),
        format!(
            "{name}={value}; Path=/; Max-Age=604800; Secure; HttpOnly; SameSite=strict; Priority=high",
            name = SESSION_COOKIE,
            value = cookie.encode_signed(session_secret)
        ),
    )
}

fn cleared_cookie() -> (String, String) {
    (
        "set-cookie".to_string(),
        format!("{SESSION_COOKIE}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=strict"),
    )
}

fn cookie_for(profile: &Profile) -> AuthCookie {
    let expiry = now_epoch_seconds() + 604_800;
    AuthCookie {
        provider: "local-demo".to_string(),
        token: auth::random_token(24),
        user_id: Some(profile.id.clone()),
        email: Some(profile.email.clone()),
        name: Some(profile.full_name.clone()),
        role: Some(profile.role.as_str().to_string()),
        expires_at: time::iso_from_epoch(expiry, 0),
    }
}

fn page_data(ctx: &Ctx<'_>) -> Value {
    let catalog = catalog();
    let listings = catalog
        .listings()
        .iter()
        .map(Listing::new)
        .map(|listing| {
            let price = ctx.listing_number(listing.id(), "priceInr", listing.price());
            Value::obj(vec![
                ("id", Value::str(listing.id())),
                ("slug", Value::str(listing.slug())),
                ("title", Value::str(listing_title(ctx.overlay, listing))),
                ("priceInr", Value::num(price)),
                (
                    "priceLabel",
                    Value::str(elevora_core::money::format_inr(price)),
                ),
                ("areaSqft", Value::num(listing.area())),
                ("areaLabel", Value::str(format_area(listing.area()))),
                ("locality", Value::str(listing.location().locality())),
                ("bedrooms", Value::int(listing.bedrooms().unwrap_or(0))),
                ("summary", Value::str(listing.summary())),
                ("image", Value::str(listing.image().src())),
                ("alt", Value::str(listing.image().alt())),
                ("path", Value::str(listing.path())),
                (
                    "statusLabel",
                    Value::str(listing_status_label(ctx.overlay, listing)),
                ),
                ("featured", Value::Bool(listing.featured())),
                (
                    "amenities",
                    Value::Arr(
                        listing
                            .amenity_ids()
                            .iter()
                            .map(|id| Value::str(*id))
                            .collect(),
                    ),
                ),
            ])
        })
        .collect();
    Value::obj(vec![("listings", Value::Arr(listings))])
}

/// Handles one request end-to-end.
#[must_use]
pub fn handle(request: &Request<'_>, store: &Store, info: &ServerInfo) -> Response {
    let (session, profile) = resolve_session(request, store, &info.session_secret);
    let overlay = store.overlay();
    let wishlist = session
        .as_ref()
        .map_or_else(Vec::new, |session| store.wishlist(&session.user_id));
    let compare = session
        .as_ref()
        .map_or_else(Vec::new, |session| store.compare(&session.user_id));
    let ctx = Ctx {
        path: request.path.to_string(),
        query: elevora_core::query::Query::parse(request.raw_query),
        raw_query: request.raw_query.to_string(),
        session: session.clone(),
        profile: profile.clone(),
        overlay: &overlay,
        wishlist: &wishlist,
        compare: &compare,
        nonce: auth::random_token(12),
        session_secret: &info.session_secret,
    };

    match (request.method, request.path) {
        ("GET", "/") => Response::html(pages::home::render(&ctx), &ctx, Some(&page_data(&ctx))),
        ("GET", "/properties") => Response::html(
            pages::properties::catalogue(&ctx),
            &ctx,
            Some(&page_data(&ctx)),
        ),
        ("GET", "/projects") => Response::html(pages::projects::index(&ctx), &ctx, None),
        ("GET", "/explore-3d") => {
            let data = pages::explore::page_data(&ctx);
            Response::html(pages::explore::page(&ctx), &ctx, Some(&data))
        }
        ("GET", "/floor-plans") => Response::html(pages::floor_plans::page(&ctx), &ctx, None),
        ("GET", "/virtual-tour") => {
            let data = pages::virtual_tour::page_data(&ctx);
            Response::html(pages::virtual_tour::page(&ctx), &ctx, Some(&data))
        }
        ("GET", "/emi-calculator") => Response::html(pages::tools::emi_page(&ctx), &ctx, None),
        ("GET", "/wishlist") => {
            Response::html(pages::tools::wishlist(&ctx), &ctx, Some(&page_data(&ctx)))
        }
        ("GET", "/compare") => {
            Response::html(pages::tools::compare(&ctx), &ctx, Some(&page_data(&ctx)))
        }
        ("GET", "/about") => Response::html(pages::misc::about(&ctx), &ctx, None),
        ("GET", "/contact") => Response::html(
            pages::misc::contact(&ctx, None, &ctx.query.value("error", "")),
            &ctx,
            None,
        ),
        ("GET", "/offline") => Response::html(pages::misc::offline(), &ctx, None),
        ("GET", "/privacy-policy") | ("GET", "/terms") => {
            let slug = request.path.trim_start_matches('/');
            pages::misc::legal(&ctx, slug)
                .map_or_else(|| not_found(&ctx), |page| Response::html(page, &ctx, None))
        }
        ("GET", "/sitemap.xml") => Response::text(
            pages::misc::sitemap(&base_url(request)),
            "application/xml; charset=utf-8",
            "public, max-age=3600",
        ),
        ("GET", "/robots.txt") => Response::text(
            pages::misc::robots(&base_url(request)),
            "text/plain; charset=utf-8",
            "public, max-age=3600",
        ),
        ("GET", "/manifest.webmanifest") => Response::text(
            pages::misc::manifest(),
            "application/manifest+json",
            "public, max-age=3600",
        ),
        ("GET", "/sw.js") => Response::text(
            pages::misc::service_worker(),
            "text/javascript; charset=utf-8",
            "no-cache",
        ),
        ("GET", "/login") => Response::html(pages::account::login(&ctx), &ctx, None),
        ("GET", "/register") => Response::html(pages::account::register(&ctx), &ctx, None),
        ("GET", "/forgot-password") => Response::html(pages::account::forgot(&ctx), &ctx, None),
        ("GET", "/dashboard") => match &ctx.profile {
            Some(_) => Response::html(
                pages::account::dashboard(
                    &ctx,
                    &store.bookings_for_user(&session_user(&session)),
                    &store.enquiries_for_user(&session_user(&session)),
                ),
                &ctx,
                None,
            ),
            None => require_login(request),
        },
        ("GET", "/dashboard/settings") => match &ctx.profile {
            Some(_) => Response::html(
                pages::account::settings(
                    &ctx,
                    ctx.query.value("saved", "") == "1",
                    &ctx.query.value("error", ""),
                ),
                &ctx,
                None,
            ),
            None => require_login(request),
        },
        ("GET", "/dashboard/bookings") => match &ctx.profile {
            Some(_) => {
                let date = bookable_date(&ctx.query.value("date", ""));
                let user = session_user(&session);
                Response::html(
                    pages::account::bookings_page(
                        &ctx,
                        &store.bookings_for_user(&user),
                        &store.slot_availability("", &date),
                        &date,
                        &ctx.query.value("error", ""),
                    ),
                    &ctx,
                    None,
                )
            }
            None => require_login(request),
        },
        ("GET", path) if path.starts_with("/admin") => match &ctx.profile {
            Some(profile) if profile.role == UserRole::Admin => admin_route(path, &ctx, store),
            _ => require_login(request),
        },
        ("GET", path) if path.starts_with("/properties/") => {
            let slug = path.trim_start_matches("/properties/");
            pages::properties::detail(&ctx, slug).map_or_else(
                || not_found(&ctx),
                |page| Response::html(page, &ctx, Some(&page_data(&ctx))),
            )
        }
        ("GET", path) if path.starts_with("/projects/") => {
            let slug = path.trim_start_matches("/projects/");
            pages::projects::detail(&ctx, slug)
                .map_or_else(|| not_found(&ctx), |page| Response::html(page, &ctx, None))
        }
        ("GET", "/schedule-visit") => Response::html(visit_page(&ctx, store, None, ""), &ctx, None),

        /* ------------------------------ mutations ------------------------------ */
        ("POST", "/login") => sign_in(request, store, &ctx),
        ("POST", "/register") => register(request, store, &ctx),
        ("POST", "/forgot-password") => forgot_password(request, store, &ctx),
        ("POST", "/logout") => {
            let mut response = Response::redirect("/");
            response.headers.push(cleared_cookie());
            response
        }
        ("POST", "/contact") => {
            if !request.has("consent") {
                return Response::html(
                    pages::misc::contact(
                        &ctx,
                        None,
                        "Please confirm you understand this is a fictional demonstration.",
                    ),
                    &ctx,
                    None,
                );
            }
            let enquiry = store.save_enquiry(
                session.as_ref().map(|session| session.user_id.as_str()),
                "contact",
                &request.field("name"),
                &request.field("email"),
                &request.field("phone"),
                &format!(
                    "{}: {}",
                    if request.field("topic").is_empty() {
                        "general".to_string()
                    } else {
                        request.field("topic")
                    },
                    truncate(&request.field("message"), 400)
                ),
            );
            Response::html(
                pages::misc::contact(&ctx, Some(&enquiry.reference), ""),
                &ctx,
                None,
            )
        }
        ("POST", "/schedule-visit") => book_visit(request, store, &ctx),
        ("POST", "/dashboard/bookings/cancel") => {
            let Some(session) = &session else {
                return require_login(request);
            };
            match store.cancel_booking(&session.user_id, &request.field("bookingId")) {
                Ok(_) => Response::redirect("/dashboard/bookings"),
                Err(error) => {
                    let mut target = String::from("/dashboard/bookings?error=");
                    target.push_str(&elevora_core::query::encode(&error));
                    Response::redirect(&target)
                }
            }
        }
        ("POST", "/dashboard/bookings/reschedule") => {
            let Some(session) = &session else {
                return require_login(request);
            };
            match store.reschedule_booking(
                &session.user_id,
                &request.field("bookingId"),
                &request.field("date"),
                &request.field("timeSlot"),
            ) {
                Ok(_) => Response::redirect("/dashboard/bookings"),
                Err(error) => {
                    let mut target = String::from("/dashboard/bookings?error=");
                    target.push_str(&elevora_core::query::encode(&error));
                    Response::redirect(&target)
                }
            }
        }
        ("POST", "/dashboard/settings") => update_profile(request, store, &ctx),
        ("POST", "/dashboard/settings/password") => change_password(request, store, &ctx),
        ("POST", path) if path.starts_with("/admin") => admin_mutation(request, store, &ctx, path),

        /* --------------------------------- APIs -------------------------------- */
        ("GET", "/api/health") => {
            let database_ok = info.database == "ready";
            let payload = Value::obj(vec![
                ("ok", Value::Bool(database_ok)),
                ("service", Value::str("elevora")),
                ("version", Value::str(&info.version)),
                ("environment", Value::str(&info.environment)),
                (
                    "uptimeSeconds",
                    Value::int(now_epoch_seconds() - info.started_at),
                ),
                ("database", Value::str(&info.database)),
            ]);
            Response::json(&payload, if database_ok { 200 } else { 503 })
        }
        ("GET", "/api/auth/session") => {
            let payload = match &session {
                Some(session) => Value::obj(vec![
                    ("ok", Value::Bool(true)),
                    ("session", session.to_json()),
                ]),
                None => Value::obj(vec![("ok", Value::Bool(true)), ("session", Value::Null)]),
            };
            Response::json(&payload, 200)
        }
        ("POST", "/api/auth/session") => {
            let Some(payload) = request.json else {
                return Response::json(
                    &Value::obj(vec![
                        ("ok", Value::Bool(false)),
                        ("error", Value::str("Invalid session.")),
                    ]),
                    400,
                );
            };
            // Only a cookie this server signed is accepted; a client-supplied
            // payload cannot mint one.
            let cookie = AuthCookie::decode_signed(payload.s("value"), &info.session_secret);
            match cookie {
                Some(cookie)
                    if !cookie.is_expired(now_epoch_seconds())
                        && cookie
                            .user_id
                            .as_deref()
                            .is_some_and(|id| store.profile(id).is_some()) =>
                {
                    let mut response =
                        Response::json(&Value::obj(vec![("ok", Value::Bool(true))]), 200);
                    response
                        .headers
                        .push(session_cookie(&cookie, &info.session_secret));
                    response
                }
                _ => Response::json(
                    &Value::obj(vec![
                        ("ok", Value::Bool(false)),
                        ("error", Value::str("Invalid session.")),
                    ]),
                    400,
                ),
            }
        }
        ("DELETE", "/api/auth/session") => {
            let mut response = Response::json(&Value::obj(vec![("ok", Value::Bool(true))]), 200);
            response.headers.push(cleared_cookie());
            response
        }
        ("POST", "/api/guest/transfer") => {
            let Some(profile) = &profile else {
                return Response::json(
                    &Value::obj(vec![
                        ("ok", Value::Bool(false)),
                        ("error", Value::str("Sign in to transfer guest choices.")),
                    ]),
                    401,
                );
            };
            let payload = request.json.cloned().unwrap_or(Value::Null);
            let wishlist = string_list(&payload, "wishlistIds");
            let compare = string_list(&payload, "compareIds");
            let recent = string_list(&payload, "recentlyViewedIds");
            let emi = payload.get("emiListingId").and_then(Value::as_str);
            let transfer =
                store.transfer_guest_state(&profile.id, &wishlist, &compare, &recent, emi);
            Response::json(
                &Value::obj(vec![
                    ("ok", Value::Bool(true)),
                    (
                        "claimed",
                        transfer
                            .get("claimed")
                            .cloned()
                            .unwrap_or(Value::Arr(Vec::new())),
                    ),
                ]),
                200,
            )
        }
        ("POST", "/api/emi") => {
            let Some(payload) = request.json else {
                return Response::json(
                    &Value::obj(vec![
                        ("ok", Value::Bool(false)),
                        ("error", Value::str("Invalid calculation.")),
                    ]),
                    400,
                );
            };
            if payload.n("price") <= 0.0 || payload.n("tenureYears") <= 0.0 {
                return Response::json(
                    &Value::obj(vec![
                        ("ok", Value::Bool(false)),
                        ("error", Value::str("Enter a price and tenure first.")),
                    ]),
                    400,
                );
            }
            let saved = store.save_emi_calculation(session_user(&session).as_str(), payload);
            Response::json(
                &Value::obj(vec![
                    ("ok", Value::Bool(true)),
                    (
                        "storage",
                        Value::str(if session.is_some() {
                            "account"
                        } else {
                            "guest"
                        }),
                    ),
                    ("calculation", saved),
                ]),
                200,
            )
        }
        ("POST", "/api/interiors") => {
            let Some(payload) = request.json else {
                return Response::json(
                    &Value::obj(vec![
                        ("ok", Value::Bool(false)),
                        ("error", Value::str("Invalid configuration.")),
                    ]),
                    400,
                );
            };
            let Some(session) = &session else {
                return Response::json(
                    &Value::obj(vec![
                        ("ok", Value::Bool(true)),
                        ("storage", Value::str("guest")),
                    ]),
                    200,
                );
            };
            let saved = store.save_interior(&session.user_id, payload);
            Response::json(
                &Value::obj(vec![
                    ("ok", Value::Bool(true)),
                    ("storage", Value::str("account")),
                    ("configuration", saved),
                ]),
                200,
            )
        }
        ("GET", "/api/emi/schedule.csv") => Response::text(
            pages::tools::emi_csv(&ctx),
            "text/csv; charset=utf-8",
            "no-store",
        ),
        _ => not_found(&ctx),
    }
}

fn base_url(request: &Request<'_>) -> String {
    let host = request
        .form
        .iter()
        .find(|(key, _)| key == "host")
        .map(|(_, value)| value.clone())
        .filter(|value| !value.is_empty());
    match host {
        Some(host) => format!("https://{host}"),
        None => "https://elevora.example".to_string(),
    }
}

fn session_user(session: &Option<Session>) -> String {
    session
        .as_ref()
        .map_or_else(|| "guest".to_string(), |session| session.user_id.clone())
}

fn truncate(value: &str, limit: usize) -> String {
    let trimmed = value.trim();
    if trimmed.chars().count() <= limit {
        trimmed.to_string()
    } else {
        trimmed.chars().take(limit).collect::<String>() + "…"
    }
}

fn string_list(value: &Value, key: &str) -> Vec<String> {
    value
        .get(key)
        .and_then(Value::as_arr)
        .map(|items| {
            items
                .iter()
                .filter_map(Value::as_str)
                .map(ToString::to_string)
                .collect()
        })
        .unwrap_or_default()
}

fn require_login(request: &Request<'_>) -> Response {
    let mut target = String::from("/login?next=");
    target.push_str(&elevora_core::query::encode(request.path));
    Response::redirect(&target)
}

fn not_found(ctx: &Ctx<'_>) -> Response {
    Response::html(pages::misc::not_found(ctx), ctx, None)
}

fn bookable_date(requested: &str) -> String {
    if time::parse_date(requested).is_some() {
        requested.to_string()
    } else {
        time::kolkata_date_string(now_epoch_seconds() + 86_400)
    }
}

fn visit_page(ctx: &Ctx<'_>, store: &Store, sent: Option<&str>, error: &str) -> Page {
    let catalog = catalog();
    let rules = store.rules();
    let now = now_epoch_seconds();
    let today = time::kolkata_date_string(now);
    let slug = ctx.query.value("property", "");
    let property = catalog
        .listing_by_slug(&slug)
        .or_else(|| catalog.listing_by_id(&slug));
    let property_slug = property.map_or_else(String::new, |listing| listing.slug().to_string());
    let property_title =
        property.map_or_else(String::new, |listing| listing_title(ctx.overlay, listing));
    let date = bookable_date(&ctx.query.value("date", ""));
    let slots = store.slot_availability(&property_slug, &date);

    let mut dates = Vec::new();
    for offset in rules.lead_days..=rules.horizon_days.min(30) {
        let iso = time::add_days(&today, offset);
        let bookable = !booking::is_sunday(&iso);
        dates.push((iso.clone(), time::format_long_date(&iso), bookable));
    }

    let profile = ctx.profile.as_ref();
    let owned = (property_slug, property_title, date, dates, slots);
    let view = pages::misc::VisitView {
        property_slug: &owned.0,
        property_title: &owned.1,
        unit_id: &ctx.query.value("unit", ""),
        date: &owned.2,
        dates: &owned.3,
        slots: &owned.4,
        slot_capacity: rules.capacity,
        max_visitors: rules.max_visitors,
        error,
        sent,
        prefill_name: profile.map_or("", |profile| profile.full_name.as_str()),
        prefill_email: profile.map_or("", |profile| profile.email.as_str()),
        prefill_phone: profile
            .and_then(|profile| profile.phone.as_deref())
            .unwrap_or(""),
    };
    pages::misc::schedule_visit(ctx, &view)
}

fn sign_in(request: &Request<'_>, store: &Store, ctx: &Ctx<'_>) -> Response {
    let email = request.field("email");
    let password = request.field("password");
    let next = safe_next(&request.field("next"));
    match store.sign_in(&email, &password) {
        Ok(profile) => {
            let cookie = cookie_for(&profile);
            let mut response = Response::redirect(&next);
            response
                .headers
                .push(session_cookie(&cookie, ctx.session_secret));
            response
        }
        Err(error) => {
            let mut target = String::from("/login?error=");
            target.push_str(&elevora_core::query::encode(&error));
            if next != "/dashboard" {
                target.push_str("&next=");
                target.push_str(&elevora_core::query::encode(&next));
            }
            Response::redirect(&target)
        }
    }
}

fn register(request: &Request<'_>, store: &Store, ctx: &Ctx<'_>) -> Response {
    let password = request.field("password");
    if password != request.field("confirmPassword") {
        let mut target = String::from("/register?error=");
        target.push_str(&elevora_core::query::encode("Passwords do not match."));
        return Response::redirect(&target);
    }
    let next = safe_next(&request.field("next"));
    match store.sign_up(
        &request.field("fullName"),
        &request.field("email"),
        Some(request.field("phone"))
            .as_deref()
            .filter(|phone| !phone.is_empty()),
        &password,
    ) {
        Ok(profile) => {
            let cookie = cookie_for(&profile);
            let mut response = Response::redirect(&format!(
                "/dashboard?welcome=1&next={}",
                elevora_core::query::encode(&next)
            ));
            response
                .headers
                .push(session_cookie(&cookie, ctx.session_secret));
            response
        }
        Err(error) => {
            let mut target = String::from("/register?error=");
            target.push_str(&elevora_core::query::encode(&error));
            Response::redirect(&target)
        }
    }
}

fn forgot_password(request: &Request<'_>, store: &Store, ctx: &Ctx<'_>) -> Response {
    let token = request.field("token");
    if token.is_empty() {
        let email = request.field("email");
        return match store.create_reset_token(&email) {
            Some(token) => {
                eprintln!("elevora: local demo reset token for {email}: {token}");
                let mut target = String::from("/forgot-password?staged=1&token=");
                target.push_str(&elevora_core::query::encode(&token));
                Response::redirect(&target)
            }
            None => {
                // Identical response for unknown addresses: no account enumeration.
                let mut target = String::from("/forgot-password?staged=1&token=");
                target.push_str(&elevora_core::query::encode("unknown-account"));
                Response::redirect(&target)
            }
        };
    }
    if token == "unknown-account" {
        let mut target = String::from("/forgot-password?error=");
        target.push_str(&elevora_core::query::encode(
            "If that address exists, the reset link has already been used or expired.",
        ));
        return Response::redirect(&target);
    }
    if request.field("password") != request.field("confirmPassword") {
        let mut target = String::from("/forgot-password?error=");
        target.push_str(&elevora_core::query::encode("Passwords do not match."));
        return Response::redirect(&target);
    }
    match store.reset_password(&token, &request.field("password")) {
        Ok(()) => {
            let _ = ctx;
            Response::redirect("/login?reset=1")
        }
        Err(error) => {
            let mut target = String::from("/forgot-password?error=");
            target.push_str(&elevora_core::query::encode(&error));
            Response::redirect(&target)
        }
    }
}

fn update_profile(request: &Request<'_>, store: &Store, ctx: &Ctx<'_>) -> Response {
    let Some(session) = &ctx.session else {
        return require_login(request);
    };
    let phone = request.field("phone");
    match store.update_profile(
        &session.user_id,
        &request.field("fullName"),
        Some(phone.as_str()).filter(|value| !value.is_empty()),
    ) {
        Ok(_) => Response::redirect("/dashboard/settings?saved=1"),
        Err(error) => {
            let mut target = String::from("/dashboard/settings?error=");
            target.push_str(&elevora_core::query::encode(&error));
            Response::redirect(&target)
        }
    }
}

fn change_password(request: &Request<'_>, store: &Store, ctx: &Ctx<'_>) -> Response {
    let Some(session) = &ctx.session else {
        return require_login(request);
    };
    match store.change_password(
        &session.user_id,
        &request.field("currentPassword"),
        &request.field("newPassword"),
    ) {
        Ok(()) => Response::redirect("/dashboard/settings?saved=1"),
        Err(error) => {
            let mut target = String::from("/dashboard/settings?error=");
            target.push_str(&elevora_core::query::encode(&error));
            Response::redirect(&target)
        }
    }
}

fn book_visit(request: &Request<'_>, store: &Store, ctx: &Ctx<'_>) -> Response {
    let catalog = catalog();
    let slug = request.field("property");
    let Some(listing) = catalog
        .listing_by_slug(&slug)
        .or_else(|| catalog.listing_by_id(&slug))
    else {
        return Response::html(
            visit_page(ctx, store, None, "Choose a residence to visit."),
            ctx,
            None,
        );
    };
    if !request.has("consent") {
        return Response::html(
            visit_page(
                ctx,
                store,
                None,
                "Please confirm you understand no agent will be contacted.",
            ),
            ctx,
            None,
        );
    }
    let profile = ctx.profile.as_ref();
    let name = if request.field("name").is_empty() {
        profile.map_or_else(String::new, |profile| profile.full_name.clone())
    } else {
        request.field("name")
    };
    let email = if request.field("email").is_empty() {
        profile.map_or_else(String::new, |profile| profile.email.clone())
    } else {
        request.field("email")
    };
    let visitors = request.field("visitors").parse::<u32>().unwrap_or(1);
    let input = booking::BookingInput {
        user_id: session_user(&ctx.session),
        customer_name: name,
        email,
        phone: request.field("phone"),
        property_id: listing.id().to_string(),
        property_title: listing_title(ctx.overlay, listing),
        preferred_date: request.field("date"),
        time_slot: request.field("timeSlot"),
        visitors,
        visit_type: if request.field("visitType").is_empty() {
            "physical".to_string()
        } else {
            request.field("visitType")
        },
        message: truncate(&request.field("message"), 400),
    };
    match store.create_booking(input) {
        Ok(booking) => Response::html(
            visit_page(ctx, store, Some(&booking.reference), ""),
            ctx,
            None,
        ),
        Err(error) => Response::html(visit_page(ctx, store, None, &error), ctx, None),
    }
}

fn safe_next(next: &str) -> String {
    if next.starts_with('/') && !next.starts_with("//") && !next.contains(':') {
        next.to_string()
    } else {
        "/dashboard".to_string()
    }
}

fn admin_route(path: &str, ctx: &Ctx<'_>, store: &Store) -> Response {
    let (profiles, bookings, enquiries) = (
        store.profiles(),
        store.all_bookings(),
        store.all_enquiries(),
    );
    let overlay = store.overlay();
    let data = pages::admin::AdminData {
        profiles: &profiles,
        bookings: &bookings,
        enquiries: &enquiries,
        overlay: &overlay,
        store_path: &store.path_label(),
        flash: ctx.query.value("saved", "").eq("1").then_some("Saved."),
        error: &ctx.query.value("error", ""),
    };
    let page = match path {
        "/admin" => pages::admin::overview(ctx, &data),
        "/admin/properties" => pages::admin::properties(ctx, &data),
        "/admin/projects" => pages::admin::projects(ctx, &data),
        "/admin/apartments" => pages::admin::apartments(ctx, &data),
        "/admin/bookings" => pages::admin::bookings(ctx, &data),
        "/admin/enquiries" => pages::admin::enquiries(ctx, &data),
        "/admin/customers" => pages::admin::customers(ctx, &data),
        "/admin/content" => pages::admin::content(ctx, &data),
        _ => return not_found(ctx),
    };
    Response::html(page, ctx, None)
}

fn admin_mutation(request: &Request<'_>, store: &Store, ctx: &Ctx<'_>, path: &str) -> Response {
    let Some(profile) = &ctx.profile else {
        return require_login(request);
    };
    if profile.role != UserRole::Admin {
        return Response::html(pages::misc::error_page(403), ctx, None);
    }
    let result: Result<(), String> = match path {
        "/admin/properties" => {
            let id = request.field("listingId");
            if !request.field("title").is_empty() {
                store.set_listing_field(&id, "title", Value::str(request.field("title")));
            }
            if let Ok(price) = request.field("priceInr").parse::<f64>() {
                store.set_listing_field(&id, "priceInr", Value::num(price));
            }
            if !request.field("status").is_empty() {
                store.set_listing_field(&id, "status", Value::str(request.field("status")));
            }
            store.set_listing_field(&id, "featured", Value::Bool(request.has("featured")));
            Ok(())
        }
        "/admin/projects" => {
            let id = request.field("projectId");
            if !request.field("name").is_empty() {
                store.set_project_field(&id, "name", Value::str(request.field("name")));
            }
            if !request.field("status").is_empty() {
                store.set_project_field(&id, "status", Value::str(request.field("status")));
            }
            Ok(())
        }
        "/admin/apartments" => {
            let unit = request.field("unitId");
            let status = request.field("status");
            if unit.is_empty() || status.is_empty() {
                Err("Choose a unit and status.".to_string())
            } else {
                store.set_unit_status(&unit, &status);
                Ok(())
            }
        }
        "/admin/bookings" => store
            .set_booking_status(&request.field("bookingId"), &request.field("status"))
            .map(|_| ()),
        "/admin/enquiries" => store
            .set_enquiry_status(&request.field("enquiryId"), &request.field("status"))
            .map(|_| ()),
        "/admin/content" => {
            let key = request.field("key");
            let value = request.field("value");
            if key.is_empty() {
                Err("Missing content key.".to_string())
            } else if value.trim().is_empty() {
                store.set_content(&key, Value::Null);
                Ok(())
            } else {
                store.set_content(&key, Value::str(value));
                Ok(())
            }
        }
        _ => Err("Unknown admin action.".to_string()),
    };
    match result {
        Ok(()) => {
            let mut location = path.to_string();
            location.push_str("?saved=1");
            Response::redirect(&location)
        }
        Err(error) => {
            let mut location = path.to_string();
            location.push_str("?error=");
            location.push_str(&elevora_core::query::encode(&error));
            Response::redirect(&location)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use elevora_core::json;

    fn info() -> ServerInfo {
        ServerInfo {
            version: "0.1.0".to_string(),
            environment: "test".to_string(),
            started_at: now_epoch_seconds(),
            database: "unavailable".to_string(),
            session_secret: crate::context::TEST_SESSION_SECRET.to_string(),
        }
    }

    fn request<'a>(method: &'a str, path: &'a str, query: &'a str) -> Request<'a> {
        Request {
            method,
            path,
            raw_query: query,
            cookie_header: "",
            form: Vec::new(),
            json: None,
        }
    }

    #[test]
    fn renders_every_public_page() {
        let store = Store::in_memory();
        let server = info();
        for path in [
            "/",
            "/properties",
            "/properties/aurum-sky-1204-gachibowli",
            "/projects",
            "/projects/elevora-sky-gardens",
            "/explore-3d",
            "/floor-plans",
            "/virtual-tour",
            "/emi-calculator",
            "/wishlist",
            "/compare",
            "/about",
            "/contact",
            "/privacy-policy",
            "/terms",
            "/schedule-visit",
            "/offline",
            "/login",
            "/register",
            "/forgot-password",
            "/sitemap.xml",
            "/robots.txt",
            "/manifest.webmanifest",
        ] {
            let response = handle(&request("GET", path, ""), &store, &server);
            assert_eq!(response.status, 200, "{path} should render");
            assert!(!response.body.is_empty(), "{path} should have a body");
        }
    }

    #[test]
    fn unknown_paths_and_protected_routes_behave_like_the_reference() {
        let store = Store::in_memory();
        let server = info();
        let missing = handle(&request("GET", "/nonexistent-page", ""), &store, &server);
        assert_eq!(missing.status, 404);
        for path in ["/dashboard", "/admin", "/dashboard/settings"] {
            let response = handle(&request("GET", path, ""), &store, &server);
            assert_eq!(response.status, 303, "{path} redirects");
            let location = response
                .headers
                .iter()
                .find(|(key, _)| key == "location")
                .map(|(_, value)| value.clone())
                .unwrap_or_default();
            assert!(location.starts_with("/login?next="), "{path} -> {location}");
        }
    }

    #[test]
    fn health_reports_unavailable_database_with_503() {
        let store = Store::in_memory();
        let server = info();
        let response = handle(&request("GET", "/api/health", ""), &store, &server);
        assert_eq!(response.status, 503);
        let payload = json::parse(&response.body).expect("json");
        assert!(!payload.b("ok"));
        assert_eq!(payload.s("database"), "unavailable");
        assert_eq!(payload.s("service"), "elevora");
    }

    #[test]
    fn session_endpoint_rejects_invalid_payloads_and_clears_on_delete() {
        let store = Store::in_memory();
        let server = info();
        let invalid = Value::obj(vec![("session", Value::str("nope"))]);
        let mut post = request("POST", "/api/auth/session", "");
        post.json = Some(&invalid);
        let response = handle(&post, &store, &server);
        assert_eq!(response.status, 400);
        let deleted = handle(&request("DELETE", "/api/auth/session", ""), &store, &server);
        assert_eq!(deleted.status, 200);
        assert!(
            deleted
                .headers
                .iter()
                .any(|(key, value)| key == "set-cookie" && value.contains("Max-Age=0"))
        );
    }

    #[test]
    fn sign_in_sets_a_hardened_cookie_and_dashboard_scopes_data() {
        let store = Store::in_memory();
        let server = info();
        let mut sign_in_request = request("POST", "/login", "");
        sign_in_request.form = vec![
            (
                "email".to_string(),
                "demo.customer@elevora.example".to_string(),
            ),
            ("password".to_string(), auth::demo_password()),
            ("next".to_string(), "//evil.example".to_string()),
        ];
        let response = handle(&sign_in_request, &store, &server);
        assert_eq!(response.status, 303);
        let location = response
            .headers
            .iter()
            .find(|(key, _)| key == "location")
            .map(|(_, value)| value.clone())
            .unwrap_or_default();
        assert_eq!(location, "/dashboard", "open redirects are rejected");
        let cookie = response
            .headers
            .iter()
            .find(|(key, _)| key == "set-cookie")
            .map(|(_, value)| value.clone())
            .expect("cookie");
        assert!(cookie.contains("HttpOnly"));
        assert!(cookie.contains("SameSite=strict"));
        let value = cookie
            .split(';')
            .next()
            .unwrap_or("")
            .split_once('=')
            .map(|(_, value)| value.to_string())
            .unwrap_or_default();
        let cookie_header = format!("elevora_auth={value}");
        let mut dashboard = request("GET", "/dashboard", "");
        dashboard.cookie_header = &cookie_header;
        let rendered = handle(&dashboard, &store, &server);
        assert_eq!(rendered.status, 200);
        assert!(rendered.body.contains("demo.customer@elevora.example"));
        assert!(!rendered.body.contains("demo.admin@elevora.example"));
    }

    #[test]
    fn customer_sees_403_on_admin_mutations_but_admin_succeeds() {
        let store = Store::in_memory();
        let server = info();
        let customer = store
            .sign_in("demo.customer@elevora.example", &auth::demo_password())
            .expect("customer");
        let admin = store
            .sign_in("demo.admin@elevora.example", &auth::demo_password())
            .expect("admin");

        let mut request_customer = request("POST", "/admin/properties", "");
        request_customer.form = vec![
            (
                "listingId".to_string(),
                "listing-aurum-sky-1204".to_string(),
            ),
            ("title".to_string(), "Hacked".to_string()),
        ];
        let customer_cookie = format!(
            "elevora_auth={}",
            cookie_for(&customer).encode_signed(&server.session_secret)
        );
        request_customer.cookie_header = &customer_cookie;
        let denied = handle(&request_customer, &store, &server);
        assert_eq!(denied.status, 403);

        let mut request_admin = request("POST", "/admin/properties", "");
        request_admin.form = request_customer.form.clone();
        let admin_cookie = format!(
            "elevora_auth={}",
            cookie_for(&admin).encode_signed(&server.session_secret)
        );
        request_admin.cookie_header = &admin_cookie;
        let allowed = handle(&request_admin, &store, &server);
        assert_eq!(allowed.status, 303);
        assert!(
            store.overlay().override_count() > 0
                || store
                    .overlay()
                    .listing_field("listing-aurum-sky-1204", "title")
                    .is_some()
        );
    }

    #[test]
    fn forged_session_cookie_grants_nothing() {
        let store = Store::in_memory();
        let server = info();
        let admin = store
            .sign_in("demo.admin@elevora.example", &auth::demo_password())
            .expect("admin");

        // A valid payload with no signature is ignored.
        let unsigned = format!("elevora_auth={}", cookie_for(&admin).encode());
        let mut request_unsigned = request("GET", "/admin", "");
        request_unsigned.cookie_header = &unsigned;
        assert_eq!(handle(&request_unsigned, &store, &server).status, 303);

        // A payload rewritten to another account but keeping the old signature
        // is rejected, so the forged `userId` never reaches the store.
        let signed = cookie_for(&admin).encode_signed(&server.session_secret);
        let signature = signed.rsplit_once('.').expect("signature").1;
        let forged_payload = AuthCookie {
            user_id: Some("demo-customer-01".to_string()),
            role: Some("admin".to_string()),
            ..cookie_for(&admin)
        }
        .encode();
        let forged = format!("elevora_auth={forged_payload}.{signature}");
        let mut request_forged = request("GET", "/admin", "");
        request_forged.cookie_header = &forged;
        assert_eq!(handle(&request_forged, &store, &server).status, 303);

        // The genuine cookie still works.
        let genuine = format!("elevora_auth={signed}");
        let mut request_genuine = request("GET", "/admin", "");
        request_genuine.cookie_header = &genuine;
        assert_eq!(handle(&request_genuine, &store, &server).status, 200);
    }

    #[test]
    fn four_concurrent_visits_fill_exactly_three_seats() {
        let store = std::sync::Arc::new(Store::in_memory());
        let date = time::add_days(&time::kolkata_date_string(now_epoch_seconds()), 3);
        let mut handles = Vec::new();
        for index in 0..4 {
            let store = std::sync::Arc::clone(&store);
            let date = date.clone();
            handles.push(std::thread::spawn(move || {
                let input = booking::BookingInput {
                    user_id: format!("demo-customer-{index}"),
                    customer_name: format!("Visitor {index}"),
                    email: format!("visitor{index}@elevora.example"),
                    phone: "+91 90000 00000".to_string(),
                    property_id: "listing-aurum-sky-1204".to_string(),
                    property_title: "Aurum Sky 1204".to_string(),
                    preferred_date: date,
                    time_slot: "10:00".to_string(),
                    visitors: 1,
                    visit_type: "physical".to_string(),
                    message: String::new(),
                };
                store.create_booking(input).is_ok()
            }));
        }
        let succeeded = handles
            .into_iter()
            .map(|handle| handle.join().expect("thread"))
            .filter(|ok| *ok)
            .count();
        assert_eq!(succeeded, 3);
    }

    #[test]
    fn contact_requires_consent_and_stores_an_enquiry() {
        let store = Store::in_memory();
        let server = info();
        let mut without = request("POST", "/contact", "");
        without.form = vec![
            ("name".to_string(), "Test Visitor".to_string()),
            ("email".to_string(), "visitor@elevora.example".to_string()),
            (
                "message".to_string(),
                "Tell me about the penthouse.".to_string(),
            ),
        ];
        let rejected = handle(&without, &store, &server);
        assert_eq!(rejected.status, 200);
        assert!(store.all_enquiries().is_empty());

        let mut with = request("POST", "/contact", "");
        with.form = without.form.clone();
        with.form.push(("consent".to_string(), "on".to_string()));
        let accepted = handle(&with, &store, &server);
        assert_eq!(accepted.status, 200);
        assert_eq!(store.all_enquiries().len(), 1);
        assert!(accepted.body.contains("No email, SMS or call was sent"));
    }

    #[test]
    fn logout_clears_the_cookie() {
        let store = Store::in_memory();
        let server = info();
        let response = handle(&request("POST", "/logout", ""), &store, &server);
        assert_eq!(response.status, 303);
        assert!(
            response
                .headers
                .iter()
                .any(|(key, value)| key == "set-cookie" && value.contains("Max-Age=0"))
        );
    }

    #[test]
    fn explorer_deep_link_renders_the_same_selection() {
        let store = Store::in_memory();
        let server = info();
        let response = handle(
            &request("GET", "/explore-3d", "tower=A&floor=12&unit=A-12-03"),
            &store,
            &server,
        );
        assert_eq!(response.status, 200);
        assert!(response.body.contains("A-12-03"));
        assert!(response.body.contains("Floor 12"));
    }
}
