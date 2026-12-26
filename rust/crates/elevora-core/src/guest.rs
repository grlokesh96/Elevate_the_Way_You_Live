//! Guest browser tools: wishlist, comparison and recently-viewed rules.
//!
//! Storage itself stays in the browser (see `static/js/elevora-guest.js`); this
//! module owns the invariants so the server, the WASM guest client and the
//! tests all agree: a four-item comparison limit, newest-first recent history
//! capped at six, and a guest→account transfer that happens exactly once per
//! category.

pub const MAX_COMPARE_ITEMS: usize = 4;
pub const MAX_RECENT_ITEMS: usize = 6;

pub const STORAGE_KEYS: [(&str, &str); 5] = [
    ("collection", "elevora-local-collection"),
    ("recentlyViewed", "elevora-recently-viewed"),
    ("bookings", "elevora-demo-bookings"),
    ("receipts", "elevora-local-receipts"),
    ("tour", "elevora-virtual-tour-preferences"),
];

pub const CLAIM_CATEGORIES: [&str; 5] = [
    "collection",
    "recently-viewed",
    "bookings",
    "receipts",
    "tour",
];

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct GuestCollection {
    pub wishlist: Vec<String>,
    pub compare: Vec<String>,
    pub emi_listing: Option<String>,
    pub recently_viewed: Vec<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct ToggleOutcome {
    pub added: bool,
    pub limit_reached: bool,
}

/// Toggles a wishlist entry.
#[must_use]
pub fn toggle_wishlist(collection: &mut GuestCollection, listing_id: &str) -> ToggleOutcome {
    if let Some(position) = collection.wishlist.iter().position(|id| id == listing_id) {
        collection.wishlist.remove(position);
        ToggleOutcome {
            added: false,
            limit_reached: false,
        }
    } else {
        collection.wishlist.push(listing_id.to_string());
        ToggleOutcome {
            added: true,
            limit_reached: false,
        }
    }
}

/// Adds to the comparison set, refusing a fifth property.
#[must_use]
pub fn add_to_compare(collection: &mut GuestCollection, listing_id: &str) -> ToggleOutcome {
    if collection.compare.iter().any(|id| id == listing_id) {
        return ToggleOutcome {
            added: true,
            limit_reached: false,
        };
    }
    if collection.compare.len() >= MAX_COMPARE_ITEMS {
        return ToggleOutcome {
            added: false,
            limit_reached: true,
        };
    }
    collection.compare.push(listing_id.to_string());
    ToggleOutcome {
        added: true,
        limit_reached: false,
    }
}

/// Toggles a comparison entry, enforcing the limit on insertion.
#[must_use]
pub fn toggle_compare(collection: &mut GuestCollection, listing_id: &str) -> ToggleOutcome {
    if let Some(position) = collection.compare.iter().position(|id| id == listing_id) {
        collection.compare.remove(position);
        ToggleOutcome {
            added: false,
            limit_reached: false,
        }
    } else {
        add_to_compare(collection, listing_id)
    }
}

/// Moves a listing to the front of the recently-viewed list.
pub fn record_recently_viewed(collection: &mut GuestCollection, listing_id: &str) {
    collection.recently_viewed.retain(|id| id != listing_id);
    collection.recently_viewed.insert(0, listing_id.to_string());
    collection.recently_viewed.truncate(MAX_RECENT_ITEMS);
}

/// One-time claim bookkeeping for the guest→account transfer.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Claims(Vec<String>);

impl Claims {
    /// Marks a category as claimed, returning true the first time only.
    pub fn claim(&mut self, category: &str) -> bool {
        if self.0.iter().any(|existing| existing == category) {
            false
        } else {
            self.0.push(category.to_string());
            true
        }
    }

    #[must_use]
    pub fn has(&self, category: &str) -> bool {
        self.0.iter().any(|existing| existing == category)
    }

    #[must_use]
    pub fn categories(&self) -> &[String] {
        &self.0
    }
}

/// Result of merging guest state into an account.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Transfer {
    pub wishlist: Vec<String>,
    pub compare: Vec<String>,
    pub recently_viewed: Vec<String>,
    pub emi_listing: Option<String>,
    pub claimed: Vec<String>,
}

/// Merges guest state into account collections exactly once per category.
///
/// Repeated sign-ins return the account state unchanged once a category has
/// been claimed, which is what makes the transfer idempotent.
#[must_use]
pub fn transfer(
    account: &GuestCollection,
    guest: &GuestCollection,
    claims: &mut Claims,
) -> Transfer {
    let mut merged = account.clone();
    let mut claimed = Vec::new();

    if claims.claim("collection") {
        for id in &guest.wishlist {
            if !merged.wishlist.iter().any(|existing| existing == id) {
                merged.wishlist.push(id.clone());
            }
        }
        for id in &guest.compare {
            if merged.compare.len() < MAX_COMPARE_ITEMS
                && !merged.compare.iter().any(|existing| existing == id)
            {
                merged.compare.push(id.clone());
            }
        }
        if merged.emi_listing.is_none() {
            merged.emi_listing = guest.emi_listing.clone();
        }
        claimed.push("collection".to_string());
    }

    if claims.claim("recently-viewed") {
        for id in guest.recently_viewed.iter().rev() {
            merged.recently_viewed.retain(|existing| existing != id);
            merged.recently_viewed.insert(0, id.clone());
        }
        merged.recently_viewed.truncate(MAX_RECENT_ITEMS);
        claimed.push("recently-viewed".to_string());
    }

    Transfer {
        wishlist: merged.wishlist,
        compare: merged.compare,
        recently_viewed: merged.recently_viewed,
        emi_listing: merged.emi_listing,
        claimed,
    }
}

#[cfg(test)]
mod tests {
    use super::{
        Claims, GuestCollection, MAX_COMPARE_ITEMS, MAX_RECENT_ITEMS, add_to_compare,
        record_recently_viewed, toggle_compare, toggle_wishlist, transfer,
    };

    #[test]
    fn wishlist_toggles_preserve_order() {
        let mut collection = GuestCollection::default();
        assert!(toggle_wishlist(&mut collection, "listing-a").added);
        assert!(toggle_wishlist(&mut collection, "listing-b").added);
        assert_eq!(collection.wishlist, vec!["listing-a", "listing-b"]);
        assert!(!toggle_wishlist(&mut collection, "listing-a").added);
        assert_eq!(collection.wishlist, vec!["listing-b"]);
    }

    #[test]
    fn comparison_stops_at_four() {
        let mut collection = GuestCollection::default();
        for id in ["a", "b", "c", "d"] {
            assert!(!toggle_compare(&mut collection, id).limit_reached);
        }
        assert_eq!(collection.compare.len(), MAX_COMPARE_ITEMS);
        let refused = add_to_compare(&mut collection, "e");
        assert!(!refused.added);
        assert!(refused.limit_reached);
        assert_eq!(collection.compare.len(), MAX_COMPARE_ITEMS);
        // Re-adding an existing id is a no-op, not a limit failure.
        assert!(add_to_compare(&mut collection, "a").added);
        // Removing then adding works again.
        let _ = toggle_compare(&mut collection, "b");
        assert!(add_to_compare(&mut collection, "e").added);
    }

    #[test]
    fn recently_viewed_is_newest_first_and_capped() {
        let mut collection = GuestCollection::default();
        for index in 0..8 {
            record_recently_viewed(&mut collection, &format!("listing-{index}"));
        }
        assert_eq!(collection.recently_viewed.len(), MAX_RECENT_ITEMS);
        assert_eq!(collection.recently_viewed[0], "listing-7");
        record_recently_viewed(&mut collection, "listing-4");
        assert_eq!(collection.recently_viewed[0], "listing-4");
        assert_eq!(
            collection
                .recently_viewed
                .iter()
                .filter(|id| *id == "listing-4")
                .count(),
            1
        );
    }

    #[test]
    fn guest_state_is_claimed_exactly_once() {
        let account = GuestCollection {
            wishlist: vec!["listing-b".to_string()],
            compare: vec!["listing-b".to_string()],
            emi_listing: None,
            recently_viewed: vec!["listing-b".to_string()],
        };
        let guest = GuestCollection {
            wishlist: vec!["listing-a".to_string(), "listing-b".to_string()],
            compare: vec!["listing-a".to_string()],
            emi_listing: Some("listing-a".to_string()),
            recently_viewed: vec!["listing-a".to_string()],
        };
        let mut claims = Claims::default();
        let first = transfer(&account, &guest, &mut claims);
        assert_eq!(first.wishlist, vec!["listing-b", "listing-a"]);
        assert_eq!(first.compare, vec!["listing-b", "listing-a"]);
        assert_eq!(first.recently_viewed, vec!["listing-a", "listing-b"]);
        assert_eq!(first.emi_listing.as_deref(), Some("listing-a"));
        assert_eq!(first.claimed.len(), 2);

        // A second sign-in must not duplicate anything or re-claim.
        let second = transfer(
            &GuestCollection {
                wishlist: first.wishlist.clone(),
                compare: first.compare.clone(),
                emi_listing: first.emi_listing.clone(),
                recently_viewed: first.recently_viewed.clone(),
            },
            &guest,
            &mut claims,
        );
        assert!(second.claimed.is_empty());
        assert_eq!(second.wishlist.len(), 2);
        assert_eq!(second.compare.len(), 2);
    }
}
