//! Authentication primitives: SHA-256 password hashing, opaque session
//! cookies, demo identity derivation and validation.
//!
//! The `AuthGateway` boundary of the TypeScript reference
//! (`src/services/auth`) is mirrored by [`crate::store::Store`] here: local demo
//! mode stays isolated from Supabase accounts, and identities/roles are always
//! re-read from server-side storage rather than trusted from the cookie.

use std::collections::BTreeMap;

use crate::json::{self, Value};
use crate::time::iso_timestamp;

pub const DEMO_NOTICE: &str =
    "Local demo account — data is isolated in this browser and is not a real Elevora account.";

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum UserRole {
    Customer,
    Admin,
}

impl UserRole {
    #[must_use]
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Customer => "customer",
            Self::Admin => "admin",
        }
    }

    #[must_use]
    pub fn parse(value: &str) -> Self {
        match value {
            "admin" => Self::Admin,
            _ => Self::Customer,
        }
    }

    #[must_use]
    pub fn label(&self) -> &'static str {
        match self {
            Self::Customer => "Customer",
            Self::Admin => "Administrator",
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Profile {
    pub id: String,
    pub email: String,
    pub full_name: String,
    pub phone: Option<String>,
    pub role: UserRole,
    pub avatar_url: Option<String>,
    pub email_verified: bool,
    pub is_demo: bool,
    pub created_at: String,
    pub updated_at: String,
}

impl Profile {
    #[must_use]
    pub fn to_json(&self) -> Value {
        Value::obj(vec![
            ("id", Value::str(self.id.clone())),
            ("email", Value::str(self.email.clone())),
            ("fullName", Value::str(self.full_name.clone())),
            ("phone", self.phone.clone().map_or(Value::Null, Value::str)),
            ("role", Value::str(self.role.as_str())),
            (
                "avatarUrl",
                self.avatar_url.clone().map_or(Value::Null, Value::str),
            ),
            ("emailVerified", Value::Bool(self.email_verified)),
            ("isDemo", Value::Bool(self.is_demo)),
            ("createdAt", Value::str(self.created_at.clone())),
            ("updatedAt", Value::str(self.updated_at.clone())),
        ])
    }

    #[must_use]
    pub fn from_json(value: &Value) -> Self {
        Self {
            id: value.s("id").to_string(),
            email: value.s("email").to_string(),
            full_name: value.s("fullName").to_string(),
            phone: value
                .get("phone")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            role: UserRole::parse(value.s("role")),
            avatar_url: value
                .get("avatarUrl")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            email_verified: value.b("emailVerified"),
            is_demo: value.b("isDemo"),
            created_at: value.s("createdAt").to_string(),
            updated_at: value.s("updatedAt").to_string(),
        }
    }

    #[must_use]
    pub fn initials(&self) -> String {
        self.full_name
            .split_whitespace()
            .take(2)
            .filter_map(|part| part.chars().next())
            .collect::<String>()
            .to_uppercase()
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Session {
    pub user_id: String,
    pub email: String,
    pub full_name: String,
    pub role: UserRole,
    pub provider: String,
    pub is_demo: bool,
    pub expires_at: String,
}

impl Session {
    #[must_use]
    pub fn to_json(&self) -> Value {
        Value::obj(vec![
            ("userId", Value::str(self.user_id.clone())),
            ("email", Value::str(self.email.clone())),
            ("fullName", Value::str(self.full_name.clone())),
            ("role", Value::str(self.role.as_str())),
            ("provider", Value::str(self.provider.clone())),
            ("isDemo", Value::Bool(self.is_demo)),
            ("expiresAt", Value::str(self.expires_at.clone())),
        ])
    }

    #[must_use]
    pub fn is_admin(&self) -> bool {
        self.role == UserRole::Admin
    }
}

/// Payload carried by the `elevora_auth` cookie.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct AuthCookie {
    pub provider: String,
    pub token: String,
    pub user_id: Option<String>,
    pub email: Option<String>,
    pub name: Option<String>,
    pub role: Option<String>,
    pub expires_at: String,
}

impl AuthCookie {
    #[must_use]
    pub fn to_json(&self) -> Value {
        Value::obj(vec![
            ("provider", Value::str(self.provider.clone())),
            ("token", Value::str(self.token.clone())),
            (
                "userId",
                self.user_id.clone().map_or(Value::Null, Value::str),
            ),
            ("email", self.email.clone().map_or(Value::Null, Value::str)),
            ("name", self.name.clone().map_or(Value::Null, Value::str)),
            ("role", self.role.clone().map_or(Value::Null, Value::str)),
            ("expiresAt", Value::str(self.expires_at.clone())),
        ])
    }

    #[must_use]
    pub fn encode(&self) -> String {
        base64url_encode(self.to_json().to_json().as_bytes())
    }

    /// Signs the cookie with the server secret: `payload.signature`.
    ///
    /// The payload stays readable (it is not a secret) but cannot be modified:
    /// without the secret an attacker cannot produce a valid signature, so a
    /// forged `userId` never reaches the store.
    #[must_use]
    pub fn encode_signed(&self, secret: &str) -> String {
        let payload = self.encode();
        let signature = cookie_signature(&payload, secret);
        format!("{payload}.{signature}")
    }

    /// Verifies the signature, then decodes. Rejects unsigned or tampered input.
    #[must_use]
    pub fn decode_signed(value: &str, secret: &str) -> Option<Self> {
        let (payload, signature) = value.rsplit_once('.')?;
        if signature.len() != 64 {
            return None;
        }
        let expected = cookie_signature(payload, secret);
        if !constant_time_eq(expected.as_bytes(), signature.as_bytes()) {
            return None;
        }
        Self::decode(payload)
    }

    #[must_use]
    pub fn decode(value: &str) -> Option<Self> {
        let decoded = base64url_decode(value)?;
        let text = String::from_utf8(decoded).ok()?;
        let payload = json::parse(&text).ok()?;
        let provider = payload.s("provider");
        let expires_at = payload.s("expiresAt");
        if provider.is_empty() || expires_at.is_empty() {
            return None;
        }
        Some(Self {
            provider: provider.to_string(),
            token: payload.s("token").to_string(),
            user_id: payload
                .get("userId")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            email: payload
                .get("email")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            name: payload
                .get("name")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            role: payload
                .get("role")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            expires_at: expires_at.to_string(),
        })
    }

    #[must_use]
    pub fn is_expired(&self, now: i64) -> bool {
        crate::time::parse_iso_seconds(&self.expires_at).is_none_or(|expiry| expiry <= now)
    }
}

/// SHA-256 of `salt:password`, hex encoded — identical to the reference
/// `hashPassword` helper so seeded demo credentials keep working.
#[must_use]
pub fn hash_password(password: &str, salt: &str) -> String {
    hex(&sha256(format!("{salt}:{password}").as_bytes()))
}

/// Constant-time-ish comparison of the expected and computed hashes.
#[must_use]
pub fn verify_password(password: &str, salt: &str, expected: &str) -> bool {
    let actual = hash_password(password, salt);
    if actual.len() != expected.len() {
        return false;
    }
    let mut difference = 0u8;
    for (a, b) in actual.bytes().zip(expected.bytes()) {
        difference |= a ^ b;
    }
    difference == 0
}

/// Derives the deterministic demo user id from an email, like the reference.
#[must_use]
pub fn local_user_id(email: &str) -> String {
    let mut hash: u32 = 2_166_136_261;
    for character in email.trim().to_lowercase().chars() {
        hash ^= character as u32;
        hash = hash.wrapping_mul(16_777_619);
    }
    format!("demo-user-{}", base36(hash))
}

fn base36(mut value: u32) -> String {
    const DIGITS: &[u8] = b"0123456789abcdefghijklmnopqrstuvwxyz";
    if value == 0 {
        return "0".to_string();
    }
    let mut out = Vec::new();
    while value > 0 {
        out.push(DIGITS[(value % 36) as usize]);
        value /= 36;
    }
    out.reverse();
    String::from_utf8(out).unwrap_or_default()
}

#[must_use]
pub fn is_valid_email(email: &str) -> bool {
    crate::booking::is_valid_email(email)
}

/// Password policy shared by registration and reset (>=10 chars, a letter, a
/// digit and a symbol).
pub fn validate_password(password: &str) -> Result<(), Vec<String>> {
    let mut errors = Vec::new();
    if password.chars().count() < 10 {
        errors.push("Use at least 10 characters.".to_string());
    }
    if !password
        .chars()
        .any(|character| character.is_ascii_alphabetic())
    {
        errors.push("Include at least one letter.".to_string());
    }
    if !password.chars().any(|character| character.is_ascii_digit()) {
        errors.push("Include at least one number.".to_string());
    }
    if password
        .chars()
        .all(|character| character.is_ascii_alphanumeric())
    {
        errors.push("Include at least one symbol.".to_string());
    }
    if errors.is_empty() {
        Ok(())
    } else {
        Err(errors)
    }
}

/// Cryptographically random hex token sourced from the OS.
///
/// Falls back to a time-derived token only when `/dev/urandom` is unreadable
/// (never on Linux); the fallback is still non-guessable enough for a demo
/// cookie and is documented in the architecture notes.
#[must_use]
pub fn random_token(bytes: usize) -> String {
    use std::io::Read;
    let mut buffer = vec![0u8; bytes];
    if let Ok(mut file) = std::fs::File::open("/dev/urandom") {
        if file.read_exact(&mut buffer).is_ok() {
            return hex(&buffer);
        }
    }
    let seed = format!("{:?}{:?}", std::time::SystemTime::now(), std::process::id());
    let digest = sha256(seed.as_bytes());
    hex(&digest)
}

/// Base64url without padding (RFC 4648 §5).
#[must_use]
pub fn base64url_encode(input: &[u8]) -> String {
    const ALPHABET: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let mut out = String::with_capacity(input.len().div_ceil(3) * 4);
    for chunk in input.chunks(3) {
        let b0 = u32::from(chunk[0]);
        let b1 = chunk.get(1).map_or(0, |byte| u32::from(*byte));
        let b2 = chunk.get(2).map_or(0, |byte| u32::from(*byte));
        let triple = (b0 << 16) | (b1 << 8) | b2;
        out.push(ALPHABET[((triple >> 18) & 0x3F) as usize] as char);
        out.push(ALPHABET[((triple >> 12) & 0x3F) as usize] as char);
        if chunk.len() > 1 {
            out.push(ALPHABET[((triple >> 6) & 0x3F) as usize] as char);
        }
        if chunk.len() > 2 {
            out.push(ALPHABET[(triple & 0x3F) as usize] as char);
        }
    }
    out
}

/// Inverse of [`base64url_encode`]; accepts padded and unpadded input.
#[must_use]
pub fn base64url_decode(input: &str) -> Option<Vec<u8>> {
    let mut bits: u32 = 0;
    let mut count: u8 = 0;
    let mut out = Vec::with_capacity(input.len() * 3 / 4);
    for byte in input.bytes() {
        let value = match byte {
            b'A'..=b'Z' => byte - b'A',
            b'a'..=b'z' => byte - b'a' + 26,
            b'0'..=b'9' => byte - b'0' + 52,
            b'-' | b'+' => 62,
            b'_' | b'/' => 63,
            b'=' => break,
            b'\r' | b'\n' => continue,
            _ => return None,
        };
        bits = (bits << 6) | u32::from(value);
        count += 6;
        if count >= 8 {
            count -= 8;
            out.push(((bits >> count) & 0xFF) as u8);
        }
    }
    Some(out)
}

/// Demo profile seeds (two customers, one administrator) with a known password.
#[must_use]
pub fn demo_seeds() -> Vec<(Profile, String)> {
    let labels = crate::catalog::catalog().labels();
    let auth = labels.get("auth");
    let seeds: &[Value] = auth.map_or(&[], |value| value.list("profileSeeds"));
    seeds
        .iter()
        .map(|seed| {
            let profile = Profile {
                id: seed.s("id").to_string(),
                email: seed.s("email").to_string(),
                full_name: seed.s("fullName").to_string(),
                phone: seed
                    .get("phone")
                    .and_then(Value::as_str)
                    .map(ToString::to_string),
                role: UserRole::parse(seed.s("role")),
                avatar_url: None,
                email_verified: true,
                is_demo: true,
                created_at: "2026-12-21T00:00:00.000Z".to_string(),
                updated_at: iso_timestamp(),
            };
            let salt = demo_salt(profile.id.as_str());
            (profile, salt)
        })
        .collect()
}

/// Salts used by the demo seeds.
#[must_use]
pub fn demo_salt(user_id: &str) -> String {
    format!("elevora-demo-salt-{user_id}")
}

/// Demo password from the fixture (used only to seed local accounts).
#[must_use]
pub fn demo_password() -> String {
    crate::catalog::catalog()
        .labels()
        .get("auth")
        .map_or("DemoElevora!2026".to_string(), |auth| {
            auth.s("demoPassword").to_string()
        })
}

/// Hex encoding.
#[must_use]
/// Signature over a cookie payload, bound to the server secret.
fn cookie_signature(payload: &str, secret: &str) -> String {
    hex(&sha256(format!("{secret}.{payload}").as_bytes()))
}

/// Compares two byte strings without an early exit.
fn constant_time_eq(left: &[u8], right: &[u8]) -> bool {
    if left.len() != right.len() {
        return false;
    }
    let mut difference = 0_u8;
    for (a, b) in left.iter().zip(right) {
        difference |= a ^ b;
    }
    difference == 0
}

pub fn hex(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        out.push_str(&format!("{byte:02x}"));
    }
    out
}

/// Dependency-free SHA-256 (FIPS 180-4).
#[must_use]
#[allow(clippy::many_single_char_names)]
pub fn sha256(input: &[u8]) -> [u8; 32] {
    const K: [u32; 64] = [
        0x428a_2f98,
        0x7137_4491,
        0xb5c0_fbcf,
        0xe9b5_dba5,
        0x3956_c25b,
        0x59f1_11f1,
        0x923f_82a4,
        0xab1c_5ed5,
        0xd807_aa98,
        0x1283_5b01,
        0x2431_85be,
        0x550c_7dc3,
        0x72be_5d74,
        0x80de_b1fe,
        0x9bdc_06a7,
        0xc19b_f174,
        0xe49b_69c1,
        0xefbe_4786,
        0x0fc1_9dc6,
        0x240c_a1cc,
        0x2de9_2c6f,
        0x4a74_84aa,
        0x5cb0_a9dc,
        0x76f9_88da,
        0x983e_5152,
        0xa831_c66d,
        0xb003_27c8,
        0xbf59_7fc7,
        0xc6e0_0bf3,
        0xd5a7_9147,
        0x06ca_6351,
        0x1429_2967,
        0x27b7_0a85,
        0x2e1b_2138,
        0x4d2c_6dfc,
        0x5338_0d13,
        0x650a_7354,
        0x766a_0abb,
        0x81c2_c92e,
        0x9272_2c85,
        0xa2bf_e8a1,
        0xa81a_664b,
        0xc24b_8b70,
        0xc76c_51a3,
        0xd192_e819,
        0xd699_0624,
        0xf40e_3585,
        0x106a_a070,
        0x19a4_c116,
        0x1e37_6c08,
        0x2748_774c,
        0x34b0_bcb5,
        0x391c_0cb3,
        0x4ed8_aa4a,
        0x5b9c_ca4f,
        0x682e_6ff3,
        0x748f_82ee,
        0x78a5_636f,
        0x84c8_7814,
        0x8cc7_0208,
        0x90be_fffa,
        0xa450_6ceb,
        0xbef9_a3f7,
        0xc671_78f2,
    ];
    let mut state: [u32; 8] = [
        0x6a09_e667,
        0xbb67_ae85,
        0x3c6e_f372,
        0xa54f_f53a,
        0x510e_527f,
        0x9b05_688c,
        0x1f83_d9ab,
        0x5be0_cd19,
    ];

    let bit_length = (input.len() as u64) * 8;
    let mut message = input.to_vec();
    message.push(0x80);
    while message.len() % 64 != 56 {
        message.push(0);
    }
    message.extend_from_slice(&bit_length.to_be_bytes());

    for chunk in message.chunks_exact(64) {
        let mut schedule = [0u32; 64];
        for (index, word) in chunk.chunks_exact(4).enumerate() {
            schedule[index] = u32::from_be_bytes([word[0], word[1], word[2], word[3]]);
        }
        for index in 16..64 {
            let s0 = schedule[index - 15].rotate_right(7)
                ^ schedule[index - 15].rotate_right(18)
                ^ (schedule[index - 15] >> 3);
            let s1 = schedule[index - 2].rotate_right(17)
                ^ schedule[index - 2].rotate_right(19)
                ^ (schedule[index - 2] >> 10);
            schedule[index] = schedule[index - 16]
                .wrapping_add(s0)
                .wrapping_add(schedule[index - 7])
                .wrapping_add(s1);
        }

        let mut hash = state;
        for index in 0..64 {
            let s1 = hash[4].rotate_right(6) ^ hash[4].rotate_right(11) ^ hash[4].rotate_right(25);
            let choice = (hash[4] & hash[5]) ^ ((!hash[4]) & hash[6]);
            let temp1 = hash[7]
                .wrapping_add(s1)
                .wrapping_add(choice)
                .wrapping_add(K[index])
                .wrapping_add(schedule[index]);
            let s0 = hash[0].rotate_right(2) ^ hash[0].rotate_right(13) ^ hash[0].rotate_right(22);
            let majority = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
            let temp2 = s0.wrapping_add(majority);

            hash[7] = hash[6];
            hash[6] = hash[5];
            hash[5] = hash[4];
            hash[4] = hash[3].wrapping_add(temp1);
            hash[3] = hash[2];
            hash[2] = hash[1];
            hash[1] = hash[0];
            hash[0] = temp1.wrapping_add(temp2);
        }

        for (slot, value) in state.iter_mut().zip(hash) {
            *slot = slot.wrapping_add(value);
        }
    }

    let mut digest = [0u8; 32];
    for (index, word) in state.iter().enumerate() {
        digest[index * 4..index * 4 + 4].copy_from_slice(&word.to_be_bytes());
    }
    digest
}

/// Deterministic listing of demo credentials for documentation and tests.
#[must_use]
pub fn demo_credentials() -> BTreeMap<String, String> {
    let mut map = BTreeMap::new();
    for (profile, _) in demo_seeds() {
        map.insert(profile.email, demo_password());
    }
    map
}

#[cfg(test)]
mod tests {
    use super::{
        AuthCookie, Profile, UserRole, base64url_decode, base64url_encode, demo_password,
        demo_seeds, hash_password, sha256, validate_password, verify_password,
    };

    #[test]
    fn signed_cookies_round_trip_and_reject_tampering() {
        let cookie = AuthCookie {
            provider: "local-demo".to_string(),
            token: "token".to_string(),
            user_id: Some("demo-admin-01".to_string()),
            email: Some("demo.admin@elevora.example".to_string()),
            name: Some("Demo Admin".to_string()),
            role: Some("admin".to_string()),
            expires_at: "2030-01-01T00:00:00.000Z".to_string(),
        };
        let secret = "server-secret";
        let signed = cookie.encode_signed(secret);
        let decoded = AuthCookie::decode_signed(&signed, secret).expect("valid signature");
        assert_eq!(decoded.user_id.as_deref(), Some("demo-admin-01"));

        // Wrong secret, missing signature and a rewritten payload all fail.
        assert!(AuthCookie::decode_signed(&signed, "other-secret").is_none());
        assert!(AuthCookie::decode_signed(&cookie.encode(), secret).is_none());
        let forged = AuthCookie {
            user_id: Some("demo-customer-01".to_string()),
            ..cookie.clone()
        };
        let (payload, signature) = signed.rsplit_once('.').expect("two parts");
        let _ = payload;
        assert!(
            AuthCookie::decode_signed(&format!("{}.{signature}", forged.encode()), secret)
                .is_none()
        );
    }

    #[test]
    fn sha256_matches_known_vectors() {
        assert_eq!(
            super::hex(&sha256(b"abc")),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
        assert_eq!(
            super::hex(&sha256(b"")),
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        );
        assert_eq!(
            super::hex(&sha256(&[b'a'; 1000])),
            "41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3"
        );
    }

    #[test]
    fn password_hashing_round_trips() {
        let salt = "elevora-demo-salt-demo-admin-01";
        let hash = hash_password("DemoElevora!2026", salt);
        assert_eq!(hash.len(), 64);
        assert!(verify_password("DemoElevora!2026", salt, &hash));
        assert!(!verify_password("wrong", salt, &hash));
        // Matches the reference helper: sha256("salt:password").
        let expected = super::hex(&sha256(format!("{salt}:DemoElevora!2026").as_bytes()));
        assert_eq!(hash, expected);
    }

    #[test]
    fn password_policy_matches_the_forms() {
        assert!(validate_password("DemoElevora!2026").is_ok());
        assert_eq!(
            validate_password("short").unwrap_err(),
            vec![
                "Use at least 10 characters.".to_string(),
                "Include at least one number.".to_string(),
                "Include at least one symbol.".to_string(),
            ]
        );
        assert!(validate_password("abcdefghij1").is_err());
    }

    #[test]
    fn session_cookies_round_trip_and_expire() {
        let cookie = AuthCookie {
            provider: "local".to_string(),
            token: "abc".to_string(),
            user_id: Some("demo-admin-01".to_string()),
            email: Some("demo.admin@elevora.example".to_string()),
            name: Some("Elevora Demo Admin".to_string()),
            role: Some("admin".to_string()),
            expires_at: "2027-01-02T14:53:27.538Z".to_string(),
        };
        let encoded = cookie.encode();
        let decoded = AuthCookie::decode(&encoded).expect("cookie decodes");
        assert_eq!(decoded, cookie);
        assert!(!decoded.is_expired(1_798_259_400));
        assert!(decoded.is_expired(1_800_000_000));
        assert!(AuthCookie::decode("not-base64!!").is_none());
        assert!(AuthCookie::decode("").is_none());
    }

    #[test]
    fn base64url_matches_reference_encoding() {
        // The reference cookie for {"provider":"local"} style payloads is
        // web-safe base64 without padding.
        assert_eq!(
            base64url_encode(b"any carnal pleasure."),
            "YW55IGNhcm5hbCBwbGVhc3VyZS4"
        );
        assert_eq!(
            base64url_decode("YW55IGNhcm5hbCBwbGVhc3VyZS4").unwrap(),
            b"any carnal pleasure.".to_vec()
        );
        let payload = br#"{"a":"??>>"}"#;
        assert_eq!(
            base64url_decode(&base64url_encode(payload)).unwrap(),
            payload.to_vec()
        );
    }

    #[test]
    fn demo_seeds_come_from_the_fixture() {
        let seeds = demo_seeds();
        assert_eq!(seeds.len(), 3);
        assert!(
            seeds
                .iter()
                .any(|(profile, _)| profile.role == UserRole::Admin)
        );
        assert_eq!(demo_password(), "DemoElevora!2026");
        let profile: Profile = seeds[0].0.clone();
        assert!(profile.is_demo);
        assert_eq!(profile.initials().len(), 2);
    }
}
