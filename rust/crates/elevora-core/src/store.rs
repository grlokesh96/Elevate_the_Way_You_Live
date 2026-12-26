//! Server-side persistence for local demo accounts, visits, enquiries and
//! admin overrides.
//!
//! The TypeScript reference keeps guest/account data in `localStorage` behind
//! the `AuthGateway`/`AccountGateway` interfaces. The Rust rebuild keeps the
//! same gateway boundaries but moves account, booking, enquiry and admin data
//! to a single-process JSON store owned by the server, so that capacity limits,
//! duplicate rejection and role checks are enforced once, server-side.
//!
//! Every mutation happens under one mutex, which is what makes the "four
//! concurrent requests, exactly three succeed" capacity rule hold. Writes are
//! atomic (`tmp` + `rename`). This is the local demo backend: Supabase remains
//! the configured production backend (see `docs/rust/architecture.md`).

use std::collections::BTreeMap;
use std::io::Write as _;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use crate::auth::{self, Profile, UserRole};
use crate::booking::{self, Booking, BookingInput, BookingStatus, Rules, SlotAvailability};
use crate::guest::{self, Claims, GuestCollection};
use crate::inventory::UnitStatus;
use crate::json::{self, Value};
use crate::time::{iso_timestamp, now_epoch_seconds};

const STORE_FILE: &str = "elevora-store.json";
const STORE_VERSION: i64 = 1;

#[derive(Clone, Debug)]
pub struct Enquiry {
    pub id: String,
    pub reference: String,
    pub user_id: Option<String>,
    pub kind: String,
    pub name: String,
    pub email: String,
    pub phone: String,
    pub summary: String,
    pub status: String,
    pub created_at: String,
}

impl Enquiry {
    #[must_use]
    pub fn to_json(&self) -> Value {
        Value::obj(vec![
            ("id", Value::str(self.id.clone())),
            ("reference", Value::str(self.reference.clone())),
            (
                "userId",
                self.user_id.clone().map_or(Value::Null, Value::str),
            ),
            ("kind", Value::str(self.kind.clone())),
            ("name", Value::str(self.name.clone())),
            ("email", Value::str(self.email.clone())),
            ("phone", Value::str(self.phone.clone())),
            ("summary", Value::str(self.summary.clone())),
            ("status", Value::str(self.status.clone())),
            ("createdAt", Value::str(self.created_at.clone())),
        ])
    }

    #[must_use]
    pub fn from_json(value: &Value) -> Self {
        Self {
            id: value.s("id").to_string(),
            reference: value.s("reference").to_string(),
            user_id: value
                .get("userId")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            kind: value.s("kind").to_string(),
            name: value.s("name").to_string(),
            email: value.s("email").to_string(),
            phone: value.s("phone").to_string(),
            summary: value.s("summary").to_string(),
            status: value.s("status").to_string(),
            created_at: value.s("createdAt").to_string(),
        }
    }
}

#[derive(Clone, Debug)]
struct StoredUser {
    profile: Profile,
    salt: String,
    password_hash: String,
}

impl StoredUser {
    fn to_json(&self) -> Value {
        Value::obj(vec![
            ("profile", self.profile.to_json()),
            ("salt", Value::str(self.salt.clone())),
            ("passwordHash", Value::str(self.password_hash.clone())),
        ])
    }

    fn from_json(value: &Value) -> Option<Self> {
        Some(Self {
            profile: Profile::from_json(value.get("profile")?),
            salt: value.s("salt").to_string(),
            password_hash: value.s("passwordHash").to_string(),
        })
    }
}

#[derive(Clone, Debug, Default)]
struct Db {
    users: Vec<StoredUser>,
    bookings: Vec<Booking>,
    enquiries: Vec<Enquiry>,
    unit_status: BTreeMap<String, String>,
    listing_fields: BTreeMap<String, BTreeMap<String, Value>>,
    project_fields: BTreeMap<String, BTreeMap<String, Value>>,
    content: BTreeMap<String, Value>,
    emi_calculations: Vec<Value>,
    interiors: Vec<Value>,
    wishlists: BTreeMap<String, Vec<String>>,
    compares: BTreeMap<String, Vec<String>>,
    resets: BTreeMap<String, (String, String)>,
    claims: BTreeMap<String, Vec<String>>,
    recent: BTreeMap<String, Vec<String>>,
    next_booking: u64,
}

impl Db {
    fn to_json(&self) -> Value {
        Value::obj(vec![
            ("version", Value::int(STORE_VERSION)),
            (
                "users",
                Value::Arr(self.users.iter().map(StoredUser::to_json).collect()),
            ),
            (
                "bookings",
                Value::Arr(self.bookings.iter().map(Booking::to_json).collect()),
            ),
            (
                "enquiries",
                Value::Arr(self.enquiries.iter().map(Enquiry::to_json).collect()),
            ),
            (
                "unitStatus",
                Value::Obj(
                    self.unit_status
                        .iter()
                        .map(|(key, value)| (key.clone(), Value::str(value.clone())))
                        .collect(),
                ),
            ),
            ("listingFields", nested_to_json(&self.listing_fields)),
            ("projectFields", nested_to_json(&self.project_fields)),
            (
                "content",
                Value::Obj(
                    self.content
                        .iter()
                        .map(|(key, value)| (key.clone(), value.clone()))
                        .collect(),
                ),
            ),
            ("emiCalculations", Value::Arr(self.emi_calculations.clone())),
            ("interiors", Value::Arr(self.interiors.clone())),
            ("wishlists", list_map_to_json(&self.wishlists)),
            ("compares", list_map_to_json(&self.compares)),
            ("claims", list_map_to_json(&self.claims)),
            ("recent", list_map_to_json(&self.recent)),
            ("nextBooking", Value::int(self.next_booking as i64)),
        ])
    }

    #[allow(clippy::field_reassign_with_default)]
    fn from_json(root: &Value) -> Self {
        let mut db = Self::default();
        db.users = root
            .list("users")
            .iter()
            .filter_map(StoredUser::from_json)
            .collect();
        db.bookings = root
            .list("bookings")
            .iter()
            .filter_map(Booking::from_json)
            .collect();
        db.enquiries = root
            .list("enquiries")
            .iter()
            .map(Enquiry::from_json)
            .collect();
        for pair in root
            .get("unitStatus")
            .and_then(Value::as_arr)
            .into_iter()
            .flatten()
        {
            let _ = pair;
        }
        if let Value::Obj(pairs) = root.get("unitStatus").unwrap_or(&Value::Null) {
            for (key, value) in pairs {
                if let Some(status) = value.as_str() {
                    db.unit_status.insert(key.clone(), status.to_string());
                }
            }
        }
        db.listing_fields = nested_from_json(root.get("listingFields"));
        db.project_fields = nested_from_json(root.get("projectFields"));
        if let Value::Obj(pairs) = root.get("content").unwrap_or(&Value::Null) {
            for (key, value) in pairs {
                db.content.insert(key.clone(), value.clone());
            }
        }
        db.emi_calculations = root.list("emiCalculations").to_vec();
        db.interiors = root.list("interiors").to_vec();
        db.wishlists = list_map_from_json(root.get("wishlists"));
        db.compares = list_map_from_json(root.get("compares"));
        db.claims = list_map_from_json(root.get("claims"));
        db.recent = list_map_from_json(root.get("recent"));
        db.next_booking = root.i("nextBooking").max(1) as u64;
        db
    }
}

fn nested_to_json(map: &BTreeMap<String, BTreeMap<String, Value>>) -> Value {
    Value::Obj(
        map.iter()
            .map(|(id, fields)| {
                (
                    id.clone(),
                    Value::Obj(
                        fields
                            .iter()
                            .map(|(key, value)| (key.clone(), value.clone()))
                            .collect(),
                    ),
                )
            })
            .collect(),
    )
}

fn nested_from_json(value: Option<&Value>) -> BTreeMap<String, BTreeMap<String, Value>> {
    let mut map = BTreeMap::new();
    if let Some(Value::Obj(pairs)) = value {
        for (id, fields) in pairs {
            if let Value::Obj(inner) = fields {
                map.insert(id.clone(), inner.iter().cloned().collect());
            }
        }
    }
    map
}

fn list_map_to_json(map: &BTreeMap<String, Vec<String>>) -> Value {
    Value::Obj(
        map.iter()
            .map(|(key, list)| {
                (
                    key.clone(),
                    Value::Arr(list.iter().map(|item| Value::str(item.clone())).collect()),
                )
            })
            .collect(),
    )
}

fn list_map_from_json(value: Option<&Value>) -> BTreeMap<String, Vec<String>> {
    let mut map = BTreeMap::new();
    if let Some(Value::Obj(pairs)) = value {
        for (key, list) in pairs {
            let items: Vec<String> = list
                .as_arr()
                .into_iter()
                .flatten()
                .filter_map(Value::as_str)
                .map(ToString::to_string)
                .collect();
            map.insert(key.clone(), items);
        }
    }
    map
}

/// Read-only admin overlay applied on top of the embedded catalogue.
#[derive(Clone, Debug, Default)]
pub struct Overlay {
    listing_fields: BTreeMap<String, BTreeMap<String, Value>>,
    project_fields: BTreeMap<String, BTreeMap<String, Value>>,
    unit_status: BTreeMap<String, String>,
    content: BTreeMap<String, Value>,
}

impl Overlay {
    #[must_use]
    pub fn listing_field(&self, listing_id: &str, field: &str) -> Option<&Value> {
        self.listing_fields
            .get(listing_id)
            .and_then(|fields| fields.get(field))
    }

    #[must_use]
    pub fn listing_string(&self, listing_id: &str, field: &str, default: &str) -> String {
        self.listing_field(listing_id, field)
            .and_then(Value::as_str)
            .map_or_else(|| default.to_string(), ToString::to_string)
    }

    #[must_use]
    pub fn listing_number(&self, listing_id: &str, field: &str, default: f64) -> f64 {
        self.listing_field(listing_id, field)
            .and_then(Value::as_f64)
            .unwrap_or(default)
    }

    #[must_use]
    pub fn listing_flag(&self, listing_id: &str, field: &str, default: bool) -> bool {
        self.listing_field(listing_id, field)
            .and_then(Value::as_bool)
            .unwrap_or(default)
    }

    #[must_use]
    pub fn project_string(&self, project_id: &str, field: &str, default: &str) -> String {
        self.project_fields
            .get(project_id)
            .and_then(|fields| fields.get(field))
            .and_then(Value::as_str)
            .map_or_else(|| default.to_string(), ToString::to_string)
    }

    #[must_use]
    pub fn unit_status(&self, unit_id: &str) -> Option<UnitStatus> {
        self.unit_status
            .get(unit_id)
            .map(|status| UnitStatus::parse(status))
    }

    #[must_use]
    pub fn content(&self, key: &str) -> Option<&Value> {
        self.content.get(key)
    }

    #[must_use]
    pub fn unit_status_overrides(&self) -> BTreeMap<String, UnitStatus> {
        self.unit_status
            .iter()
            .map(|(key, status)| (key.clone(), UnitStatus::parse(status)))
            .collect()
    }

    #[must_use]
    pub fn override_count(&self) -> usize {
        self.unit_status.len()
            + self.listing_fields.len()
            + self.project_fields.len()
            + self.content.len()
    }
}

/// Local demo data store.
pub struct Store {
    path: PathBuf,
    inner: Mutex<Db>,
}

impl Store {
    /// Opens (or seeds) a store in `dir`.
    ///
    /// # Errors
    /// Returns an I/O error when the directory cannot be created.
    pub fn open(dir: impl AsRef<Path>) -> std::io::Result<Self> {
        let dir = dir.as_ref().to_path_buf();
        std::fs::create_dir_all(&dir)?;
        let path = dir.join(STORE_FILE);
        let db = match std::fs::read_to_string(&path) {
            Ok(text) => json::parse(&text).map_or_else(
                |error| {
                    eprintln!("elevora: ignoring corrupt store ({error})");
                    Db::default()
                },
                |value| Db::from_json(&value),
            ),
            Err(_) => Db::default(),
        };
        let store = Self {
            path,
            inner: Mutex::new(db),
        };
        store.seed_demo_users();
        Ok(store)
    }

    /// In-memory store for tests and previews without a writable data dir.
    #[must_use]
    pub fn in_memory() -> Self {
        let store = Self {
            path: PathBuf::new(),
            inner: Mutex::new(Db::default()),
        };
        store.seed_demo_users();
        store
    }

    fn seed_demo_users(&self) {
        let mut db = self.lock();
        if db.users.is_empty() {
            for (profile, salt) in auth::demo_seeds() {
                let password_hash = auth::hash_password(&auth::demo_password(), &salt);
                db.users.push(StoredUser {
                    profile,
                    salt,
                    password_hash,
                });
            }
            db.next_booking = 1;
            drop(db);
            self.persist();
        }
    }

    fn lock(&self) -> std::sync::MutexGuard<'_, Db> {
        self.inner
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
    }

    fn persist(&self) {
        if self.path.as_os_str().is_empty() {
            return;
        }
        let snapshot = {
            let db = self.lock();
            db.to_json().to_json()
        };
        let temporary = self.path.with_extension("json.tmp");
        let write = std::fs::File::create(&temporary).and_then(|mut file| {
            file.write_all(snapshot.as_bytes())?;
            file.sync_all()
        });
        if let Err(error) = write.and_then(|()| std::fs::rename(&temporary, &self.path)) {
            eprintln!(
                "elevora: could not persist store ({}): {error}",
                self.path.display()
            );
        }
    }

    /// Human-readable store location for the admin console footer.
    #[must_use]
    pub fn path_label(&self) -> String {
        if self.path.as_os_str().is_empty() {
            "in-memory".to_string()
        } else {
            self.path.display().to_string()
        }
    }

    #[must_use]
    pub fn overlay(&self) -> Overlay {
        let db = self.lock();
        Overlay {
            listing_fields: db.listing_fields.clone(),
            project_fields: db.project_fields.clone(),
            unit_status: db.unit_status.clone(),
            content: db.content.clone(),
        }
    }

    #[must_use]
    pub fn rules(&self) -> Rules {
        Rules::from_catalog()
    }

    /* ------------------------------- accounts ------------------------------ */

    /// Signs in a demo account, returning the stored profile.
    ///
    /// # Errors
    /// Returns a generic message for unknown emails and wrong passwords so the
    /// response cannot be used to enumerate accounts.
    pub fn sign_in(&self, email: &str, password: &str) -> Result<Profile, String> {
        let email = email.trim().to_lowercase();
        let db = self.lock();
        let user = db
            .users
            .iter()
            .find(|user| user.profile.email.eq_ignore_ascii_case(&email));
        match user {
            Some(user) if auth::verify_password(password, &user.salt, &user.password_hash) => {
                Ok(user.profile.clone())
            }
            _ => Err("Email or password is incorrect.".to_string()),
        }
    }

    /// Registers a new local demo account.
    ///
    /// # Errors
    /// Returns validation messages or a duplicate-account error.
    pub fn sign_up(
        &self,
        full_name: &str,
        email: &str,
        phone: Option<&str>,
        password: &str,
    ) -> Result<Profile, String> {
        let full_name = full_name.trim();
        let email = email.trim().to_lowercase();
        if full_name.chars().count() < 2 {
            return Err("Please enter at least 2 characters.".to_string());
        }
        if !auth::is_valid_email(&email) {
            return Err("Enter a valid email address.".to_string());
        }
        if let Some(phone) = phone {
            if phone.chars().count() > 20 {
                return Err("Please keep the phone number under 20 characters.".to_string());
            }
        }
        if let Err(errors) = auth::validate_password(password) {
            return Err(errors.join(" "));
        }
        {
            let db = self.lock();
            if db
                .users
                .iter()
                .any(|user| user.profile.email.eq_ignore_ascii_case(&email))
            {
                return Err("An account with this email already exists.".to_string());
            }
        }
        let now = iso_timestamp();
        let profile = Profile {
            id: auth::local_user_id(&email),
            email: email.clone(),
            full_name: full_name.to_string(),
            phone: phone.map(ToString::to_string),
            role: UserRole::Customer,
            avatar_url: None,
            email_verified: true,
            is_demo: true,
            created_at: now.clone(),
            updated_at: now,
        };
        let salt = auth::random_token(8);
        let password_hash = auth::hash_password(password, &salt);
        {
            let mut db = self.lock();
            db.users.push(StoredUser {
                profile: profile.clone(),
                salt,
                password_hash,
            });
        }
        self.persist();
        Ok(profile)
    }

    #[must_use]
    pub fn profile(&self, user_id: &str) -> Option<Profile> {
        let db = self.lock();
        db.users
            .iter()
            .find(|user| user.profile.id == user_id)
            .map(|user| user.profile.clone())
    }

    #[must_use]
    pub fn profile_by_email(&self, email: &str) -> Option<Profile> {
        let email = email.trim().to_lowercase();
        let db = self.lock();
        db.users
            .iter()
            .find(|user| user.profile.email.eq_ignore_ascii_case(&email))
            .map(|user| user.profile.clone())
    }

    /// Updates profile text fields.
    ///
    /// # Errors
    /// Returns a validation message for invalid input.
    pub fn update_profile(
        &self,
        user_id: &str,
        full_name: &str,
        phone: Option<&str>,
    ) -> Result<Profile, String> {
        let full_name = full_name.trim();
        if full_name.chars().count() < 2 {
            return Err("Please enter at least 2 characters.".to_string());
        }
        let mut db = self.lock();
        let user = db
            .users
            .iter_mut()
            .find(|user| user.profile.id == user_id)
            .ok_or_else(|| "Profile not found.".to_string())?;
        user.profile.full_name = full_name.to_string();
        user.profile.phone = phone
            .filter(|value| !value.trim().is_empty())
            .map(ToString::to_string);
        user.profile.updated_at = iso_timestamp();
        let profile = user.profile.clone();
        drop(db);
        self.persist();
        Ok(profile)
    }

    /// Changes a password after verifying the current one.
    ///
    /// # Errors
    /// Returns an error for a wrong current password or a weak new password.
    pub fn change_password(
        &self,
        user_id: &str,
        current_password: &str,
        new_password: &str,
    ) -> Result<(), String> {
        auth::validate_password(new_password).map_err(|errors| errors.join(" "))?;
        let salt = auth::random_token(8);
        let hash = auth::hash_password(new_password, &salt);
        let mut db = self.lock();
        let user = db
            .users
            .iter_mut()
            .find(|user| user.profile.id == user_id)
            .ok_or_else(|| "Profile not found.".to_string())?;
        if !auth::verify_password(current_password, &user.salt, &user.password_hash) {
            return Err("Current password is incorrect.".to_string());
        }
        user.salt = salt;
        user.password_hash = hash;
        user.profile.updated_at = iso_timestamp();
        drop(db);
        self.persist();
        Ok(())
    }

    /// Creates a demo password-reset token. Nothing is emailed; the reference
    /// returns the reset URL to the caller for the same reason.
    #[must_use]
    pub fn create_reset_token(&self, email: &str) -> Option<String> {
        let email = email.trim().to_lowercase();
        let token = auth::random_token(16);
        let mut db = self.lock();
        let user = db
            .users
            .iter()
            .find(|user| user.profile.email.eq_ignore_ascii_case(&email))?;
        let user_id = user.profile.id.clone();
        db.resets.insert(token.clone(), (user_id, email));
        drop(db);
        self.persist();
        Some(token)
    }

    /// Consumes a reset token and stores the new password.
    ///
    /// # Errors
    /// Returns an error for an unknown token or a weak password.
    pub fn reset_password(&self, token: &str, password: &str) -> Result<(), String> {
        auth::validate_password(password).map_err(|errors| errors.join(" "))?;
        let salt = auth::random_token(8);
        let hash = auth::hash_password(password, &salt);
        let mut db = self.lock();
        let (user_id, _) = db
            .resets
            .remove(token)
            .ok_or_else(|| "This reset link is invalid or has already been used.".to_string())?;
        let user = db
            .users
            .iter_mut()
            .find(|user| user.profile.id == user_id)
            .ok_or_else(|| "Profile not found.".to_string())?;
        user.salt = salt;
        user.password_hash = hash;
        user.profile.updated_at = iso_timestamp();
        drop(db);
        self.persist();
        Ok(())
    }

    #[must_use]
    pub fn profiles(&self) -> Vec<Profile> {
        let db = self.lock();
        db.users.iter().map(|user| user.profile.clone()).collect()
    }

    /* ------------------------------- bookings ------------------------------ */

    /// Creates a visit request, enforcing window, duplicates and capacity.
    ///
    /// # Errors
    /// Returns the reference implementation's user-facing messages.
    pub fn create_booking(&self, input: BookingInput) -> Result<Booking, String> {
        let now = now_epoch_seconds();
        let rules = self.rules();
        booking::validate_input(&input, now, rules)?;

        let mut db = self.lock();
        let slot_key = booking::slot_key(
            &input.user_id,
            &input.property_id,
            &input.preferred_date,
            &input.time_slot,
        );
        let duplicate = db.bookings.iter().any(|existing| {
            existing.status.is_active()
                && booking::slot_key(
                    &existing.user_id,
                    &existing.property_id,
                    &existing.preferred_date,
                    &existing.time_slot,
                ) == slot_key
        });
        if duplicate {
            return Err("You already have an active booking for this property and time slot. Reschedule or cancel it first.".to_string());
        }

        let active_in_slot = db
            .bookings
            .iter()
            .filter(|existing| {
                existing.property_id == input.property_id
                    && existing.preferred_date == input.preferred_date
                    && existing.time_slot == input.time_slot
                    && existing.status.is_active()
            })
            .count();
        if active_in_slot >= rules.capacity {
            return Err(
                "This time slot is now full. Please choose another slot in Asia/Kolkata."
                    .to_string(),
            );
        }

        let sequence = db.next_booking;
        db.next_booking += 1;
        let id = format!("booking-{sequence:06}");
        let timestamp = iso_timestamp();
        let booking = Booking {
            id: id.clone(),
            reference: booking::reference_for(&id, now),
            user_id: input.user_id,
            customer_name: input.customer_name.trim().to_string(),
            email: input.email.trim().to_lowercase(),
            phone: input.phone.trim().to_string(),
            property_id: input.property_id,
            property_title: input.property_title,
            preferred_date: input.preferred_date,
            time_slot: input.time_slot,
            visitors: input.visitors,
            visit_type: input.visit_type,
            message: input.message.trim().to_string(),
            status: BookingStatus::Requested,
            created_at: timestamp.clone(),
            updated_at: timestamp,
            cancelled_at: None,
            rescheduled_from: None,
        };
        db.bookings.push(booking.clone());
        drop(db);
        self.persist();
        Ok(booking)
    }

    /// Reschedules a booking owned by the user.
    ///
    /// # Errors
    /// Returns ownership, window, duplicate and capacity errors.
    pub fn reschedule_booking(
        &self,
        user_id: &str,
        booking_id: &str,
        date: &str,
        slot: &str,
    ) -> Result<Booking, String> {
        let now = now_epoch_seconds();
        let rules = self.rules();
        if !booking::is_bookable_date(date, now, rules) {
            return Err(
                "Choose a future date within the next 90 days for the rescheduled visit."
                    .to_string(),
            );
        }
        if !booking::available_slots(date, now, rules)
            .iter()
            .any(|candidate| candidate == slot)
        {
            return Err("That time slot is not available for rescheduling.".to_string());
        }

        let mut db = self.lock();
        let index = db
            .bookings
            .iter()
            .position(|existing| existing.id == booking_id && existing.user_id == user_id)
            .ok_or_else(|| "Booking not found for this profile.".to_string())?;
        if db.bookings[index].status == BookingStatus::Cancelled {
            return Err(
                "A cancelled booking cannot be rescheduled. Create a new booking.".to_string(),
            );
        }
        let property_id = db.bookings[index].property_id.clone();
        let duplicate = db.bookings.iter().enumerate().any(|(position, existing)| {
            position != index
                && existing.user_id == user_id
                && existing.property_id == property_id
                && existing.preferred_date == date
                && existing.time_slot == slot
                && existing.status.is_active()
        });
        if duplicate {
            return Err(
                "You already have another active booking for that property and slot.".to_string(),
            );
        }
        let active_in_slot = db
            .bookings
            .iter()
            .enumerate()
            .filter(|(position, existing)| {
                *position != index
                    && existing.property_id == property_id
                    && existing.preferred_date == date
                    && existing.time_slot == slot
                    && existing.status.is_active()
            })
            .count();
        if active_in_slot >= rules.capacity {
            return Err("The requested reschedule slot is full. Choose another time.".to_string());
        }

        let previous = (
            db.bookings[index].preferred_date.clone(),
            db.bookings[index].time_slot.clone(),
        );
        {
            let booking = &mut db.bookings[index];
            booking.preferred_date = date.to_string();
            booking.time_slot = slot.to_string();
            booking.status = BookingStatus::Rescheduled;
            booking.updated_at = iso_timestamp();
            booking.rescheduled_from = Some(previous);
        }
        let updated = db.bookings[index].clone();
        drop(db);
        self.persist();
        Ok(updated)
    }

    /// Cancels a booking owned by the user.
    ///
    /// # Errors
    /// Returns ownership and already-cancelled errors.
    pub fn cancel_booking(&self, user_id: &str, booking_id: &str) -> Result<Booking, String> {
        let mut db = self.lock();
        let index = db
            .bookings
            .iter()
            .position(|existing| existing.id == booking_id && existing.user_id == user_id)
            .ok_or_else(|| "Booking not found for this profile.".to_string())?;
        if db.bookings[index].status == BookingStatus::Cancelled {
            return Err("This booking is already cancelled.".to_string());
        }
        let timestamp = iso_timestamp();
        {
            let booking = &mut db.bookings[index];
            booking.status = BookingStatus::Cancelled;
            booking.updated_at = timestamp.clone();
            booking.cancelled_at = Some(timestamp);
        }
        let updated = db.bookings[index].clone();
        drop(db);
        self.persist();
        Ok(updated)
    }

    #[must_use]
    pub fn bookings_for_user(&self, user_id: &str) -> Vec<Booking> {
        let db = self.lock();
        let mut bookings: Vec<Booking> = db
            .bookings
            .iter()
            .filter(|booking| booking.user_id == user_id)
            .cloned()
            .collect();
        bookings.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        bookings
    }

    #[must_use]
    pub fn all_bookings(&self) -> Vec<Booking> {
        let db = self.lock();
        let mut bookings = db.bookings.clone();
        bookings.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        bookings
    }

    /// Admin status change (confirmed, completed, cancelled…).
    ///
    /// # Errors
    /// Returns an error when the booking does not exist.
    pub fn set_booking_status(&self, booking_id: &str, status: &str) -> Result<Booking, String> {
        let mut db = self.lock();
        let index = db
            .bookings
            .iter()
            .position(|booking| booking.id == booking_id)
            .ok_or_else(|| "Booking not found.".to_string())?;
        let timestamp = iso_timestamp();
        {
            let booking = &mut db.bookings[index];
            booking.status = BookingStatus::parse(status);
            booking.updated_at = timestamp.clone();
            if booking.status == BookingStatus::Cancelled {
                booking.cancelled_at = Some(timestamp);
            }
        }
        let updated = db.bookings[index].clone();
        drop(db);
        self.persist();
        Ok(updated)
    }

    #[must_use]
    pub fn slot_availability(&self, property_id: &str, date: &str) -> Vec<SlotAvailability> {
        let db = self.lock();
        booking::slot_availability(
            property_id,
            date,
            &db.bookings,
            now_epoch_seconds(),
            self.rules(),
        )
    }

    /* ------------------------------ enquiries ------------------------------ */

    /// Stores a local enquiry receipt. Nothing is emailed.
    pub fn save_enquiry(
        &self,
        user_id: Option<&str>,
        kind: &str,
        name: &str,
        email: &str,
        phone: &str,
        summary: &str,
    ) -> Enquiry {
        let timestamp = iso_timestamp();
        let mut db = self.lock();
        let sequence = db.enquiries.len() + 1;
        let enquiry = Enquiry {
            id: format!("enquiry-{sequence:06}"),
            reference: format!("ELV-E-{sequence:06}"),
            user_id: user_id.map(ToString::to_string),
            kind: kind.to_string(),
            name: name.trim().to_string(),
            email: email.trim().to_lowercase(),
            phone: phone.trim().to_string(),
            summary: summary.trim().to_string(),
            status: if user_id.is_some() {
                "new".to_string()
            } else {
                "local".to_string()
            },
            created_at: timestamp,
        };
        db.enquiries.push(enquiry.clone());
        drop(db);
        self.persist();
        enquiry
    }

    #[must_use]
    pub fn enquiries_for_user(&self, user_id: &str) -> Vec<Enquiry> {
        let db = self.lock();
        db.enquiries
            .iter()
            .filter(|enquiry| enquiry.user_id.as_deref() == Some(user_id))
            .cloned()
            .collect()
    }

    #[must_use]
    pub fn all_enquiries(&self) -> Vec<Enquiry> {
        let db = self.lock();
        db.enquiries.clone()
    }

    /// Admin lead-status change.
    ///
    /// # Errors
    /// Returns an error when the enquiry does not exist.
    pub fn set_enquiry_status(&self, id: &str, status: &str) -> Result<Enquiry, String> {
        let mut db = self.lock();
        let enquiry = db
            .enquiries
            .iter_mut()
            .find(|enquiry| enquiry.id == id)
            .ok_or_else(|| "Enquiry not found.".to_string())?;
        enquiry.status = status.to_string();
        let updated = enquiry.clone();
        drop(db);
        self.persist();
        Ok(updated)
    }

    /* --------------------------- account extras ---------------------------- */

    pub fn save_wishlist(&self, user_id: &str, ids: &[String]) {
        let mut db = self.lock();
        db.wishlists.insert(user_id.to_string(), ids.to_vec());
        drop(db);
        self.persist();
    }

    #[must_use]
    pub fn wishlist(&self, user_id: &str) -> Vec<String> {
        self.lock()
            .wishlists
            .get(user_id)
            .cloned()
            .unwrap_or_default()
    }

    pub fn save_compare(&self, user_id: &str, ids: &[String]) {
        let mut db = self.lock();
        db.compares.insert(user_id.to_string(), ids.to_vec());
        drop(db);
        self.persist();
    }

    #[must_use]
    pub fn compare(&self, user_id: &str) -> Vec<String> {
        self.lock()
            .compares
            .get(user_id)
            .cloned()
            .unwrap_or_default()
    }

    /// Merges guest browser state into the account exactly once per category.
    ///
    /// Returns the merged account state plus the categories claimed by this
    /// call. A repeated call with the same payload changes nothing.
    #[must_use]
    pub fn transfer_guest_state(
        &self,
        user_id: &str,
        wishlist: &[String],
        compare: &[String],
        recent: &[String],
        emi_listing: Option<&str>,
    ) -> Value {
        let mut db = self.lock();
        let account = GuestCollection {
            wishlist: db.wishlists.get(user_id).cloned().unwrap_or_default(),
            compare: db.compares.get(user_id).cloned().unwrap_or_default(),
            emi_listing: None,
            recently_viewed: db.recent.get(user_id).cloned().unwrap_or_default(),
        };
        let guest = GuestCollection {
            wishlist: wishlist.to_vec(),
            compare: compare.to_vec(),
            emi_listing: emi_listing.map(ToString::to_string),
            recently_viewed: recent.to_vec(),
        };
        let mut claims = Claims::default();
        for category in db.claims.get(user_id).cloned().unwrap_or_default() {
            let _ = claims.claim(&category);
        }
        let transfer = guest::transfer(&account, &guest, &mut claims);
        db.wishlists
            .insert(user_id.to_string(), transfer.wishlist.clone());
        db.compares
            .insert(user_id.to_string(), transfer.compare.clone());
        db.recent
            .insert(user_id.to_string(), transfer.recently_viewed.clone());
        db.claims
            .insert(user_id.to_string(), claims.categories().to_vec());
        let claimed = transfer.claimed.clone();
        drop(db);
        self.persist();
        Value::obj(vec![
            (
                "wishlist",
                Value::Arr(
                    transfer
                        .wishlist
                        .iter()
                        .map(|id| Value::str(id.clone()))
                        .collect(),
                ),
            ),
            (
                "compare",
                Value::Arr(
                    transfer
                        .compare
                        .iter()
                        .map(|id| Value::str(id.clone()))
                        .collect(),
                ),
            ),
            (
                "recentlyViewed",
                Value::Arr(
                    transfer
                        .recently_viewed
                        .iter()
                        .map(|id| Value::str(id.clone()))
                        .collect(),
                ),
            ),
            (
                "emiListingId",
                transfer.emi_listing.map_or(Value::Null, Value::str),
            ),
            (
                "claimed",
                Value::Arr(claimed.into_iter().map(Value::str).collect()),
            ),
        ])
    }

    /// Account-scoped guest collections (used by the dashboard).
    #[must_use]
    pub fn account_collections(&self, user_id: &str) -> Value {
        let db = self.lock();
        Value::obj(vec![
            (
                "wishlist",
                Value::Arr(
                    db.wishlists
                        .get(user_id)
                        .cloned()
                        .unwrap_or_default()
                        .into_iter()
                        .map(Value::str)
                        .collect(),
                ),
            ),
            (
                "compare",
                Value::Arr(
                    db.compares
                        .get(user_id)
                        .cloned()
                        .unwrap_or_default()
                        .into_iter()
                        .map(Value::str)
                        .collect(),
                ),
            ),
            (
                "recentlyViewed",
                Value::Arr(
                    db.recent
                        .get(user_id)
                        .cloned()
                        .unwrap_or_default()
                        .into_iter()
                        .map(Value::str)
                        .collect(),
                ),
            ),
        ])
    }

    /// Stores an EMI calculation snapshot for the dashboard.
    #[must_use]
    pub fn save_emi_calculation(&self, user_id: &str, payload: &Value) -> Value {
        let mut db = self.lock();
        let id = format!("emi-{}", db.emi_calculations.len() + 1);
        let record = payload
            .clone()
            .with("id", Value::str(id.clone()))
            .with("userId", Value::str(user_id))
            .with("savedAt", Value::str(iso_timestamp()));
        db.emi_calculations.push(record.clone());
        drop(db);
        self.persist();
        record
    }

    #[must_use]
    pub fn emi_calculations(&self, user_id: &str) -> Vec<Value> {
        let db = self.lock();
        db.emi_calculations
            .iter()
            .filter(|record| record.s("userId") == user_id)
            .cloned()
            .collect()
    }

    /// Stores an interior customisation snapshot for the dashboard.
    #[must_use]
    pub fn save_interior(&self, user_id: &str, payload: &Value) -> Value {
        let mut db = self.lock();
        let id = format!("interior-{}", db.interiors.len() + 1);
        let record = payload
            .clone()
            .with("id", Value::str(id.clone()))
            .with("userId", Value::str(user_id))
            .with("savedAt", Value::str(iso_timestamp()));
        db.interiors.push(record.clone());
        drop(db);
        self.persist();
        record
    }

    #[must_use]
    pub fn interiors(&self, user_id: &str) -> Vec<Value> {
        let db = self.lock();
        db.interiors
            .iter()
            .filter(|record| record.s("userId") == user_id)
            .cloned()
            .collect()
    }

    /* ------------------------------- admin --------------------------------- */

    /// Sets the availability of a generated inventory unit.
    pub fn set_unit_status(&self, unit_id: &str, status: &str) {
        let mut db = self.lock();
        db.unit_status
            .insert(unit_id.to_string(), status.to_string());
        drop(db);
        self.persist();
    }

    /// Sets a field override on a catalogue listing.
    pub fn set_listing_field(&self, listing_id: &str, field: &str, value: Value) {
        let mut db = self.lock();
        db.listing_fields
            .entry(listing_id.to_string())
            .or_default()
            .insert(field.to_string(), value);
        drop(db);
        self.persist();
    }

    /// Sets a field override on a project.
    pub fn set_project_field(&self, project_id: &str, field: &str, value: Value) {
        let mut db = self.lock();
        db.project_fields
            .entry(project_id.to_string())
            .or_default()
            .insert(field.to_string(), value);
        drop(db);
        self.persist();
    }

    /// Sets an editorial content override (amenity or testimonial copy).
    pub fn set_content(&self, key: &str, value: Value) {
        let mut db = self.lock();
        db.content.insert(key.to_string(), value);
        drop(db);
        self.persist();
    }

    /// Aggregate figures for the admin overview.
    #[must_use]
    pub fn metrics(&self) -> Value {
        let db = self.lock();
        let active_bookings = db
            .bookings
            .iter()
            .filter(|booking| booking.status.is_active())
            .count();
        let open_enquiries = db
            .enquiries
            .iter()
            .filter(|enquiry| enquiry.status != "closed")
            .count();
        Value::obj(vec![
            ("customers", Value::int(db.users.len() as i64)),
            ("bookings", Value::int(db.bookings.len() as i64)),
            ("activeBookings", Value::int(active_bookings as i64)),
            ("enquiries", Value::int(db.enquiries.len() as i64)),
            ("openEnquiries", Value::int(open_enquiries as i64)),
            ("unitOverrides", Value::int(db.unit_status.len() as i64)),
            (
                "listingOverrides",
                Value::int(db.listing_fields.len() as i64),
            ),
            ("wishlists", Value::int(db.wishlists.len() as i64)),
            (
                "emiCalculations",
                Value::int(db.emi_calculations.len() as i64),
            ),
        ])
    }
}

#[cfg(test)]
mod tests {
    use super::Store;
    use crate::booking::BookingStatus;
    use crate::json::Value;
    use crate::time::{add_days, iso_timestamp, kolkata_date_string, now_epoch_seconds};
    use std::sync::Arc;
    use std::sync::atomic::{AtomicUsize, Ordering};

    fn date_in(days: i64) -> String {
        let today = kolkata_date_string(now_epoch_seconds());
        let mut candidate = add_days(&today, days);
        while crate::booking::is_sunday(&candidate) {
            candidate = add_days(&candidate, 1);
        }
        candidate
    }

    fn input(user: &str, date: &str, slot: &str) -> crate::booking::BookingInput {
        crate::booking::BookingInput {
            user_id: user.to_string(),
            customer_name: "Aarav Demo".to_string(),
            email: format!("{user}@elevora.example"),
            phone: "+91 90000 00001".to_string(),
            property_id: "listing-aurum-sky-1204".to_string(),
            property_title: "The Aurum Sky Residences · 1204".to_string(),
            preferred_date: date.to_string(),
            time_slot: slot.to_string(),
            visitors: 2,
            visit_type: "physical".to_string(),
            message: "Please show the corner residence.".to_string(),
        }
    }

    #[test]
    fn demo_accounts_sign_in_and_isolate_profiles() {
        let store = Store::in_memory();
        let profile = store
            .sign_in("demo.customer@elevora.example", "DemoElevora!2026")
            .expect("demo sign-in");
        assert_eq!(profile.id, "demo-customer-01");
        assert!(
            store
                .sign_in("demo.customer@elevora.example", "nope")
                .is_err()
        );
        assert!(
            store
                .sign_in("missing@elevora.example", "DemoElevora!2026")
                .is_err()
        );
        let admin = store
            .sign_in("demo.admin@elevora.example", "DemoElevora!2026")
            .expect("admin sign-in");
        assert!(admin.role == crate::auth::UserRole::Admin);
        assert_eq!(store.profiles().len(), 3);
    }

    #[test]
    fn registration_creates_a_customer_profile() {
        let store = Store::in_memory();
        let profile = store
            .sign_up(
                "Meera Demo",
                "new.resident@elevora.example",
                Some("+91 90000 00123"),
                "Roshan!2026x",
            )
            .expect("sign up");
        assert_eq!(profile.role, crate::auth::UserRole::Customer);
        assert_eq!(store.profiles().len(), 4);
        assert!(
            store
                .sign_up(
                    "Meera Demo",
                    "NEW.resident@elevora.example",
                    None,
                    "Roshan!2026x"
                )
                .is_err()
        );
        assert!(store.sign_up("M", "bad", None, "weak").is_err());
        assert!(
            store
                .sign_in("new.resident@elevora.example", "Roshan!2026x")
                .is_ok()
        );
    }

    #[test]
    fn bookings_enforce_duplicates_and_capacity() {
        let store = Store::in_memory();
        let date = date_in(7);
        let first = store
            .create_booking(input("demo-customer-01", &date, "11:00"))
            .expect("first");
        assert_eq!(first.status, BookingStatus::Requested);
        assert!(first.reference.starts_with("ELV-B-"));
        let duplicate = store.create_booking(input("demo-customer-01", &date, "11:00"));
        assert!(
            duplicate
                .unwrap_err()
                .contains("already have an active booking")
        );
        store
            .create_booking(input("demo-customer-02", &date, "11:00"))
            .expect("second");
        store
            .create_booking(input("demo-admin-01", &date, "11:00"))
            .expect("third");
        let full = store.create_booking(input("demo-overflow", &date, "11:00"));
        assert!(full.unwrap_err().contains("full"));
        let availability = store.slot_availability("listing-aurum-sky-1204", &date);
        let slot = availability
            .iter()
            .find(|slot| slot.time_slot == "11:00")
            .expect("slot");
        assert_eq!(slot.booked, 3);
        assert_eq!(slot.available, 0);
    }

    #[test]
    fn reschedule_and_cancel_free_the_slot() {
        let store = Store::in_memory();
        let date = date_in(7);
        let new_date = date_in(9);
        let booking = store
            .create_booking(input("demo-customer-01", &date, "11:00"))
            .expect("book");
        let rescheduled = store
            .reschedule_booking("demo-customer-01", &booking.id, &new_date, "15:00")
            .expect("reschedule");
        assert_eq!(rescheduled.status, BookingStatus::Rescheduled);
        assert_eq!(
            rescheduled.rescheduled_from,
            Some((date.clone(), "11:00".to_string()))
        );
        assert!(
            store
                .reschedule_booking("demo-customer-02", &booking.id, &new_date, "15:00")
                .is_err(),
            "other profiles cannot touch the booking"
        );
        let cancelled = store
            .cancel_booking("demo-customer-01", &booking.id)
            .expect("cancel");
        assert_eq!(cancelled.status, BookingStatus::Cancelled);
        assert!(cancelled.cancelled_at.is_some());
        let availability = store.slot_availability("listing-aurum-sky-1204", &new_date);
        let slot = availability
            .iter()
            .find(|slot| slot.time_slot == "15:00")
            .expect("slot");
        assert_eq!(slot.available, 3);
        assert!(
            store
                .cancel_booking("demo-customer-01", &booking.id)
                .is_err()
        );
    }

    #[test]
    fn four_concurrent_requests_only_fill_three_seats() {
        let store = Arc::new(Store::in_memory());
        let date = date_in(11);
        let successes = Arc::new(AtomicUsize::new(0));
        let mut handles = Vec::new();
        for index in 0..4 {
            let store = Arc::clone(&store);
            let successes = Arc::clone(&successes);
            let date = date.clone();
            handles.push(std::thread::spawn(move || {
                let user = format!("demo-concurrent-{index}");
                if store.create_booking(input(&user, &date, "12:00")).is_ok() {
                    successes.fetch_add(1, Ordering::SeqCst);
                }
            }));
        }
        for handle in handles {
            handle.join().expect("thread joins");
        }
        assert_eq!(successes.load(Ordering::SeqCst), 3);
        let availability = store.slot_availability("listing-aurum-sky-1204", &date);
        let slot = availability
            .iter()
            .find(|slot| slot.time_slot == "12:00")
            .expect("slot");
        assert_eq!(slot.booked, 3);
        assert_eq!(slot.available, 0);
    }

    #[test]
    fn enquiries_are_scoped_to_their_owner() {
        let store = Store::in_memory();
        let receipt = store.save_enquiry(
            Some("demo-customer-01"),
            "enquiry",
            "Aarav Demo",
            "demo.customer@elevora.example",
            "+91 90000 00001",
            "Interested in 1204.",
        );
        assert_eq!(receipt.status, "new");
        store.save_enquiry(
            None,
            "newsletter",
            "Guest",
            "guest@elevora.example",
            "",
            "Newsletter",
        );
        assert_eq!(store.enquiries_for_user("demo-customer-01").len(), 1);
        assert_eq!(store.enquiries_for_user("demo-customer-02").len(), 0);
        assert_eq!(store.all_enquiries().len(), 2);
        store
            .set_enquiry_status(&receipt.id, "closed")
            .expect("status");
        assert_eq!(store.all_enquiries()[0].status, "closed");
    }

    #[test]
    fn admin_overrides_appear_in_the_overlay() {
        let store = Store::in_memory();
        store.set_unit_status("A-12-03", "reserved");
        store.set_listing_field("listing-aurum-sky-1204", "priceInr", Value::int(29_000_000));
        store.set_project_field("project-aurum-sky", "name", Value::str("Aurum Sky Gardens"));
        store.set_content("amenity.swimming-pool.title", Value::str("Infinity pool"));
        let overlay = store.overlay();
        assert_eq!(
            overlay.unit_status("A-12-03"),
            Some(crate::inventory::UnitStatus::Reserved)
        );
        assert_eq!(
            overlay.listing_number("listing-aurum-sky-1204", "priceInr", 0.0),
            29_000_000.0
        );
        assert_eq!(
            overlay.project_string("project-aurum-sky", "name", "fallback"),
            "Aurum Sky Gardens"
        );
        assert_eq!(
            overlay
                .content("amenity.swimming-pool.title")
                .and_then(Value::as_str),
            Some("Infinity pool")
        );
        assert_eq!(store.metrics().i("unitOverrides"), 1);
    }

    #[test]
    fn password_reset_tokens_are_single_use() {
        let store = Store::in_memory();
        let token = store
            .create_reset_token("demo.customer@elevora.example")
            .expect("token");
        assert!(store.reset_password(&token, "NewPassword!2026").is_ok());
        assert!(store.reset_password(&token, "NewPassword!2026").is_err());
        assert!(
            store
                .sign_in("demo.customer@elevora.example", "NewPassword!2026")
                .is_ok()
        );
        assert!(
            store
                .create_reset_token("missing@elevora.example")
                .is_none()
        );
    }

    #[test]
    fn guest_state_transfers_exactly_once() {
        let store = Store::in_memory();
        let wishlist = vec!["listing-aurum-sky-1204".to_string()];
        let compare = vec!["listing-courtyard-villa-07".to_string()];
        let recent = vec!["listing-ivory-crest-ph01".to_string()];
        let first = store.transfer_guest_state(
            "demo-customer-01",
            &wishlist,
            &compare,
            &recent,
            Some("listing-aurum-sky-1204"),
        );
        assert_eq!(first.list("wishlist").len(), 1);
        assert_eq!(first.list("claimed").len(), 2);
        let second = store.transfer_guest_state(
            "demo-customer-01",
            &wishlist,
            &compare,
            &recent,
            Some("listing-aurum-sky-1204"),
        );
        assert_eq!(
            second.list("wishlist").len(),
            1,
            "no duplicate wishlist entries"
        );
        assert_eq!(second.list("compare").len(), 1);
        assert_eq!(second.list("claimed").len(), 0, "nothing is claimed twice");
        assert_eq!(
            store
                .account_collections("demo-customer-01")
                .list("recentlyViewed")
                .len(),
            1
        );
    }

    #[test]
    fn persists_across_reopen() {
        let dir = std::env::temp_dir().join(format!(
            "elevora-store-test-{}",
            iso_timestamp().replace(':', "-")
        ));
        let store = Store::open(&dir).expect("open store");
        let date = date_in(14);
        store
            .create_booking(input("demo-customer-01", &date, "16:00"))
            .expect("book");
        store.set_unit_status("B-05-01", "sold");
        drop(store);

        let reopened = Store::open(&dir).expect("reopen store");
        assert_eq!(reopened.all_bookings().len(), 1);
        assert_eq!(
            reopened.overlay().unit_status("B-05-01"),
            Some(crate::inventory::UnitStatus::Sold)
        );
        assert_eq!(reopened.profiles().len(), 3);
        let _ = std::fs::remove_dir_all(&dir);
    }
}
