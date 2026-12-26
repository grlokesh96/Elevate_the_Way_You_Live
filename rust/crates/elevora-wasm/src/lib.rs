//! WebAssembly exports for the browser bundle.
//!
//! The reference implementation runs EMI arithmetic in JavaScript. The rebuild
//! ships the *same Rust functions* as a small WASM module so the client and the
//! server can never disagree, and so a shared link reproduces identical figures.
//!
//! The ABI is deliberately tiny and safe: `f64`/`u32` in, `f64`/`u32` out, no
//! pointers, no allocator hand-off, no DOM, no storage, no secrets, no database.
//!
//! Build: `rust/build-wasm.sh` → `crates/elevora-web/static/wasm/elevora_core.wasm`.

// The only `unsafe` in the workspace: `#[unsafe(no_mangle)]` on scalar-only C
// ABI exports. There are no unsafe blocks, pointers, allocations or syscalls.
#![allow(unsafe_code)]

use elevora_core::emi;

/// Monthly EMI for a principal in rupees, annual rate in percent, tenure in years.
#[unsafe(no_mangle)]
pub extern "C" fn emi_monthly(
    principal_inr: f64,
    annual_rate_percent: f64,
    tenure_years: f64,
) -> f64 {
    emi::calculate_emi(principal_inr, annual_rate_percent, tenure_years).monthly_emi
}

/// Total interest over the life of the loan.
#[unsafe(no_mangle)]
pub extern "C" fn emi_total_interest(
    principal_inr: f64,
    annual_rate_percent: f64,
    tenure_years: f64,
) -> f64 {
    emi::calculate_emi(principal_inr, annual_rate_percent, tenure_years).total_interest
}

/// Rounded down payment for a price and percentage.
#[unsafe(no_mangle)]
pub extern "C" fn down_payment(price_inr: f64, percent: f64) -> f64 {
    emi::calculate_down_payment(price_inr, percent)
}

/// Loan amount after clamping the down payment to the price.
#[unsafe(no_mangle)]
pub extern "C" fn loan_amount(price_inr: f64, down_payment_inr: f64) -> f64 {
    emi::clamp_loan_amount(price_inr, down_payment_inr)
}

/// Deterministic Sky Gardens price for a tower/floor/sequence triple.
#[unsafe(no_mangle)]
pub extern "C" fn inventory_price(tower: u32, floor: u32, sequence: u32) -> f64 {
    let code = match tower {
        0 => "A",
        1 => "B",
        2 => "C",
        _ => return 0.0,
    };
    elevora_core::inventory::price_for(code, floor, sequence) as f64
}

/// ABI marker so the loader can verify the module it fetched.
#[unsafe(no_mangle)]
pub extern "C" fn abi_version() -> u32 {
    1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exports_match_the_server_values() {
        assert_eq!(abi_version(), 1);
        let principal = 22_800_000.0;
        assert!(
            (emi_monthly(principal, 8.5, 20.0)
                - emi::calculate_emi(principal, 8.5, 20.0).monthly_emi)
                .abs()
                < f64::EPSILON
        );
        assert_eq!(down_payment(28_500_000.0, 20.0), 5_700_000.0);
        assert_eq!(loan_amount(28_500_000.0, 5_700_000.0), 22_800_000.0);
        assert_eq!(inventory_price(0, 1, 1), 14_500_000.0);
        assert_eq!(inventory_price(9, 1, 1), 0.0);
    }
}
