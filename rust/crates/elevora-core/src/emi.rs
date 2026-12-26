//! Reducing-balance EMI, amortisation and yearly repayment.
//!
//! Port of `src/lib/emi.ts`. Intermediate values stay unrounded: the monthly
//! EMI is a raw `f64`, and only presentation rounds. Tests compare against the
//! exported TypeScript fixture with a relative tolerance of 1e-9 and an
//! absolute tolerance of 1e-6 rupees.

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct EmiResult {
    pub monthly_emi: f64,
    pub total_interest: f64,
    pub total_payment: f64,
    pub principal: f64,
    pub months: u32,
    pub monthly_rate: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct AmortizationRow {
    pub month: u32,
    pub year: u32,
    pub opening_balance: f64,
    pub emi: f64,
    pub principal_component: f64,
    pub interest_component: f64,
    pub closing_balance: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct YearlyRepaymentRow {
    pub year: u32,
    pub principal_paid: f64,
    pub interest_paid: f64,
    pub total_paid: f64,
    pub closing_balance: f64,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct LoanValidation {
    pub valid: bool,
    pub errors: Vec<String>,
}

/// Standard reducing-balance EMI.
///
/// A zero-interest loan is the principal divided by the number of months.
#[must_use]
pub fn calculate_emi(principal_inr: f64, annual_rate_percent: f64, tenure_years: f64) -> EmiResult {
    let principal = principal_inr.max(0.0);
    let months = ((tenure_years * 12.0).round() as i64).max(1) as u32;
    let annual_rate = annual_rate_percent.max(0.0);
    let monthly_rate = annual_rate / 12.0 / 100.0;

    if monthly_rate == 0.0 {
        return EmiResult {
            monthly_emi: principal / f64::from(months),
            total_interest: 0.0,
            total_payment: principal,
            principal,
            months,
            monthly_rate,
        };
    }

    let factor = (1.0 + monthly_rate).powi(months as i32);
    let monthly_emi = (principal * monthly_rate * factor) / (factor - 1.0);
    let total_payment = monthly_emi * f64::from(months);

    EmiResult {
        monthly_emi,
        total_interest: (total_payment - principal).max(0.0),
        total_payment,
        principal,
        months,
        monthly_rate,
    }
}

/// Rounded down-payment for a percentage of the price.
#[must_use]
pub fn calculate_down_payment(price_inr: f64, percent: f64) -> f64 {
    crate::money::round_half_away((price_inr * percent.clamp(0.0, 100.0)) / 100.0)
}

/// Loan amount after the down payment, never negative.
#[must_use]
pub fn clamp_loan_amount(property_price: f64, down_payment: f64) -> f64 {
    (property_price - down_payment.max(0.0)).max(0.0)
}

#[derive(Clone, Copy, Debug)]
pub struct LoanInputs {
    pub property_price: f64,
    pub down_payment: f64,
    pub loan_amount: f64,
    pub annual_rate: f64,
    pub tenure_years: f64,
}

#[must_use]
pub fn validate_inputs(inputs: LoanInputs) -> LoanValidation {
    let mut errors = Vec::new();
    if !inputs.property_price.is_finite() || inputs.property_price < 0.0 {
        errors.push("Property price must be a valid non-negative amount.".to_string());
    }
    if !inputs.down_payment.is_finite() || inputs.down_payment < 0.0 {
        errors.push("Down payment must be a valid non-negative amount.".to_string());
    }
    if inputs.property_price.is_finite() && inputs.down_payment > inputs.property_price {
        errors.push("Down payment cannot exceed the property price.".to_string());
    }
    if !inputs.loan_amount.is_finite() || inputs.loan_amount < 0.0 {
        errors.push("Loan amount must be a valid non-negative amount.".to_string());
    }
    if !inputs.annual_rate.is_finite() || !(0.0..=50.0).contains(&inputs.annual_rate) {
        errors.push("Interest rate must be between 0% and 50% per annum.".to_string());
    }
    if !inputs.tenure_years.is_finite()
        || !(1.0..=40.0).contains(&inputs.tenure_years)
        || inputs.tenure_years.fract() != 0.0
    {
        errors.push("Loan tenure must be a whole number between 1 and 40 years.".to_string());
    }
    LoanValidation {
        valid: errors.is_empty(),
        errors,
    }
}

/// Month-by-month schedule; the final row absorbs rounding residue.
#[must_use]
pub fn amortization_schedule(
    principal_inr: f64,
    annual_rate_percent: f64,
    tenure_years: f64,
) -> Vec<AmortizationRow> {
    let result = calculate_emi(principal_inr, annual_rate_percent, tenure_years);
    let mut rows = Vec::with_capacity(result.months as usize);
    let mut balance = principal_inr.max(0.0);

    for month in 1..=result.months {
        let interest_component = balance * result.monthly_rate;
        let is_final = month == result.months;
        let mut principal_component = result.monthly_emi - interest_component;
        let mut emi = result.monthly_emi;

        if is_final {
            principal_component = balance;
            emi = principal_component + interest_component;
        }
        if principal_component > balance {
            principal_component = balance;
            emi = principal_component + interest_component;
        }

        let closing_balance = (balance - principal_component).max(0.0);
        rows.push(AmortizationRow {
            month,
            year: month.div_ceil(12),
            opening_balance: balance,
            emi,
            principal_component,
            interest_component,
            closing_balance,
        });
        balance = closing_balance;
    }
    rows
}

/// Yearly aggregation of the amortisation schedule.
#[must_use]
pub fn yearly_repayment(
    principal_inr: f64,
    annual_rate_percent: f64,
    tenure_years: f64,
) -> Vec<YearlyRepaymentRow> {
    let schedule = amortization_schedule(principal_inr, annual_rate_percent, tenure_years);
    let mut years: Vec<YearlyRepaymentRow> = Vec::new();
    for row in schedule {
        if let Some(existing) = years
            .last_mut()
            .filter(|existing| existing.year == row.year)
        {
            existing.principal_paid += row.principal_component;
            existing.interest_paid += row.interest_component;
            existing.total_paid += row.emi;
            existing.closing_balance = row.closing_balance;
        } else {
            years.push(YearlyRepaymentRow {
                year: row.year,
                principal_paid: row.principal_component,
                interest_paid: row.interest_component,
                total_paid: row.emi,
                closing_balance: row.closing_balance,
            });
        }
    }
    years
}

/// Price per square foot, guarding against a zero area.
#[must_use]
pub fn price_per_sqft(price_inr: f64, area_sqft: f64) -> f64 {
    if !area_sqft.is_finite() || area_sqft <= 0.0 {
        0.0
    } else {
        price_inr / area_sqft
    }
}

/// CSV export offered by the calculator.
#[must_use]
pub fn schedule_csv(rows: &[AmortizationRow]) -> String {
    let mut out = String::from(
        "Month,Year,Opening balance (INR),EMI (INR),Principal (INR),Interest (INR),Closing balance (INR)\n",
    );
    for row in rows {
        out.push_str(&format!(
            "{},{},{:.2},{:.2},{:.2},{:.2},{:.2}\n",
            row.month,
            row.year,
            row.opening_balance,
            row.emi,
            row.principal_component,
            row.interest_component,
            row.closing_balance
        ));
    }
    out
}

#[cfg(test)]
mod tests {
    use super::{
        LoanInputs, amortization_schedule, calculate_down_payment, calculate_emi,
        clamp_loan_amount, schedule_csv, validate_inputs, yearly_repayment,
    };
    use crate::json;

    const FIXTURE: &str = include_str!("../../../fixtures/emi.json");

    fn close(actual: f64, expected: f64) -> bool {
        let tolerance = 1e-9 * expected.abs().max(1.0) + 1e-6;
        (actual - expected).abs() <= tolerance
    }

    #[test]
    fn matches_every_reference_case_within_tolerance() {
        let fixture = json::parse(FIXTURE).expect("emi fixture parses");
        for case in fixture.list("cases") {
            let input = case.get("input").expect("input");
            let principal = input.n("principal");
            let rate = input.n("rate");
            let years = input.n("years");
            let result = calculate_emi(principal, rate, years);
            let expected = case.get("result").expect("result");

            assert!(
                close(result.monthly_emi, expected.n("monthlyEmi")),
                "emi {principal}"
            );
            assert!(
                close(result.total_interest, expected.n("totalInterest")),
                "interest {principal}"
            );
            assert!(
                close(result.total_payment, expected.n("totalPayment")),
                "total {principal}"
            );
            assert_eq!(result.months, expected.i("months") as u32);

            let monthly = amortization_schedule(principal, rate, years);
            assert_eq!(monthly.len(), expected.i("months") as usize);
            let last = monthly.last().expect("schedule rows");
            assert!(
                last.closing_balance.abs() < 1e-6,
                "closing balance reaches zero"
            );
            for (actual, expected_row) in monthly.iter().zip(case.list("monthly")) {
                assert_eq!(actual.month, expected_row.i("month") as u32);
                assert!(close(
                    actual.interest_component,
                    expected_row.n("interestComponent")
                ));
                assert!(close(
                    actual.principal_component,
                    expected_row.n("principalComponent")
                ));
                assert!(close(
                    actual.closing_balance,
                    expected_row.n("closingBalance")
                ));
            }

            let yearly = yearly_repayment(principal, rate, years);
            assert_eq!(yearly.len(), case.list("yearly").len());
            for (actual, expected_year) in yearly.iter().zip(case.list("yearly")) {
                assert!(close(
                    actual.closing_balance,
                    expected_year.n("closingBalance")
                ));
                assert!(close(actual.interest_paid, expected_year.n("interestPaid")));
            }
        }
    }

    #[test]
    fn zero_interest_loans_split_the_principal_evenly() {
        let result = calculate_emi(5_000_000.0, 0.0, 10.0);
        assert!((result.monthly_emi - 5_000_000.0 / 120.0).abs() < 1e-9);
        assert_eq!(result.total_interest, 0.0);
        assert_eq!(result.total_payment, 5_000_000.0);
        let schedule = amortization_schedule(5_000_000.0, 0.0, 10.0);
        assert_eq!(schedule.len(), 120);
        assert!(schedule.iter().all(|row| row.interest_component == 0.0));
        assert!(schedule.last().expect("last row").closing_balance.abs() < 1e-9);
    }

    #[test]
    fn down_payment_and_loan_amounts_are_clamped_and_rounded() {
        assert_eq!(calculate_down_payment(28_500_000.0, 30.0), 8_550_000.0);
        assert_eq!(calculate_down_payment(28_500_000.0, 0.0), 0.0);
        assert_eq!(calculate_down_payment(28_500_000.0, 100.0), 28_500_000.0);
        assert_eq!(clamp_loan_amount(28_500_000.0, 8_550_000.0), 19_950_000.0);
        assert_eq!(clamp_loan_amount(28_500_000.0, 30_000_000.0), 0.0);
    }

    #[test]
    fn validation_reports_the_same_messages() {
        let invalid = validate_inputs(LoanInputs {
            property_price: 28_500_000.0,
            down_payment: 30_000_000.0,
            loan_amount: -1_500_000.0,
            annual_rate: 51.0,
            tenure_years: 2.5,
        });
        assert!(!invalid.valid);
        assert_eq!(
            invalid.errors,
            vec![
                "Down payment cannot exceed the property price.",
                "Loan amount must be a valid non-negative amount.",
                "Interest rate must be between 0% and 50% per annum.",
                "Loan tenure must be a whole number between 1 and 40 years.",
            ]
        );

        let valid = validate_inputs(LoanInputs {
            property_price: 28_500_000.0,
            down_payment: 8_550_000.0,
            loan_amount: 19_950_000.0,
            annual_rate: 8.5,
            tenure_years: 20.0,
        });
        assert!(valid.valid);
        assert!(valid.errors.is_empty());
    }

    #[test]
    fn csv_export_has_a_header_and_one_row_per_month() {
        let rows = amortization_schedule(2_000_000.0, 9.0, 1.0);
        let csv = schedule_csv(&rows);
        let lines: Vec<&str> = csv.lines().collect();
        assert_eq!(lines.len(), 13);
        assert!(lines[0].starts_with("Month,Year,Opening balance"));
        assert!(lines[1].starts_with("1,1,"));
    }
}
