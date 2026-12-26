//! Guest tools: EMI calculator, wishlist and comparison.
//!
//! Guest collections live in the browser (see `docs/rust/architecture.md`), so
//! these pages render the *shell* and let the hydration bundle fill it from
//! `localStorage`. Signed-in visitors get a server-rendered view of the account
//! copy, and nothing is overwritten on hydration.

use elevora_core::catalog::{Listing, catalog};
use elevora_core::emi::{
    self, AmortizationRow, LoanInputs, YearlyRepaymentRow, price_per_sqft, schedule_csv,
};
use elevora_core::guest::MAX_COMPARE_ITEMS;
use elevora_core::money::{format_area, format_inr};

use crate::cards::{
    listing_price, listing_status_label, listing_title, number_label, property_card,
};
use crate::context::{Ctx, Page};
use crate::html::escape;
use crate::ui::{breadcrumbs, container, eyebrow, notice};

const EMI_DEFAULTS: (f64, f64, f64, f64) = (28_500_000.0, 20.0, 12.0, 20.0);

/// `/emi-calculator`
#[must_use]
pub fn emi_page(ctx: &Ctx<'_>) -> Page {
    let catalog = catalog();
    let property_param = ctx.query.value("property", "");
    let property = catalog
        .listing_by_slug(&property_param)
        .or_else(|| catalog.listing_by_id(&property_param));

    let price = ctx
        .query
        .number("price", property.map_or(EMI_DEFAULTS.0, Listing::price));
    let down_percent = ctx.query.number("down", EMI_DEFAULTS.1);
    let annual_rate = ctx.query.number("rate", EMI_DEFAULTS.2);
    let tenure = ctx.query.number("tenure", EMI_DEFAULTS.3);

    let down_payment = emi::calculate_down_payment(price, down_percent);
    let loan_amount = emi::clamp_loan_amount(price, down_payment);
    let validation = emi::validate_inputs(LoanInputs {
        property_price: price,
        down_payment,
        loan_amount,
        annual_rate,
        tenure_years: tenure,
    });
    let result = emi::calculate_emi(loan_amount, annual_rate, tenure);
    let monthly_schedule = emi::amortization_schedule(loan_amount, annual_rate, tenure);
    let yearly_schedule = emi::yearly_repayment(loan_amount, annual_rate, tenure);

    let validation_html = if validation.valid {
        String::new()
    } else {
        format!(
            r##"<div role="alert" class="mt-4 border border-red-900/20 bg-red-50 p-4"><p class="font-sans text-[10px] uppercase tracking-[0.18em] text-red-900">Check these inputs</p><ul class="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-red-900/80">{}</ul></div>"##,
            validation
                .errors
                .iter()
                .map(|error| format!("<li>{}</li>", escape(error)))
                .collect::<String>()
        )
    };

    let yearly_rows = yearly_schedule
        .iter()
        .map(|year: &YearlyRepaymentRow| {
            format!(
                r##"<tr class="border-b border-midnight/10"><th scope="row" class="py-2 pr-4 text-left font-sans text-[11px] text-midnight">{year}</th><td class="py-2 pr-4 font-sans text-[11px] text-charcoal/70">{principal}</td><td class="py-2 pr-4 font-sans text-[11px] text-charcoal/70">{interest}</td><td class="py-2 pr-4 font-sans text-[11px] text-charcoal/70">{total}</td><td class="py-2 font-sans text-[11px] text-midnight">{balance}</td></tr>"##,
                year = year.year,
                principal = escape(&format_inr(year.principal_paid)),
                interest = escape(&format_inr(year.interest_paid)),
                total = escape(&format_inr(year.total_paid)),
                balance = escape(&format_inr(year.closing_balance)),
            )
        })
        .collect::<String>();
    let monthly_rows = monthly_schedule
        .iter()
        .take(12)
        .map(|month: &AmortizationRow| {
            format!(
                r##"<tr class="border-b border-midnight/10"><th scope="row" class="py-2 pr-4 text-left font-sans text-[10px] text-midnight">{month}</th><td class="py-2 pr-4 font-sans text-[10px] text-charcoal/70">{opening}</td><td class="py-2 pr-4 font-sans text-[10px] text-charcoal/70">{emi}</td><td class="py-2 pr-4 font-sans text-[10px] text-charcoal/70">{principal}</td><td class="py-2 pr-4 font-sans text-[10px] text-charcoal/70">{interest}</td><td class="py-2 font-sans text-[10px] text-midnight">{closing}</td></tr>"##,
                month = month.month,
                opening = escape(&format_inr(month.opening_balance)),
                emi = escape(&format_inr(month.emi)),
                principal = escape(&format_inr(month.principal_component)),
                interest = escape(&format_inr(month.interest_component)),
                closing = escape(&format_inr(month.closing_balance)),
            )
        })
        .collect::<String>();

    let property_options = catalog
        .listings()
        .iter()
        .map(Listing::new)
        .map(|listing| {
            format!(
                r##"<option value="{slug}"{selected}>{title} · {price}</option>"##,
                slug = escape(listing.slug()),
                selected = if property.is_some_and(|chosen| chosen.id() == listing.id()) {
                    " selected"
                } else {
                    ""
                },
                title = escape(listing.title()),
                price = escape(&format_inr(listing.price())),
            )
        })
        .collect::<String>();

    let csv_query = format!(
        "price={price}&down={down}&rate={rate}&tenure={tenure}",
        price = crate::cards::number_label(price),
        down = crate::cards::number_label(down_percent),
        rate = crate::cards::number_label(annual_rate),
        tenure = crate::cards::number_label(tenure),
    );

    let interest_share = if result.total_payment > 0.0 {
        (result.total_interest / result.total_payment * 100.0).round()
    } else {
        0.0
    };

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">{header}</section>
<section class="bg-ivory py-14 sm:py-20">
  <div class="mx-auto grid w-full max-w-[1440px] gap-10 px-6 sm:px-10 lg:grid-cols-12 lg:px-16">
    <div class="lg:col-span-7">
      <form method="get" action="/emi-calculator" class="border border-midnight/12 bg-white p-6" data-emi-form>
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60 sm:col-span-2">Property<select name="property" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal"><option value="">Custom amount</option>{property_options}</select></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Property price (₹)<input name="price" type="number" min="0" step="50000" value="{price}" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" data-emi-price /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Down payment (%)<input name="down" type="number" min="0" max="100" step="1" value="{down}" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" data-emi-down /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Interest rate (% p.a.)<input name="rate" type="number" min="0" max="50" step="0.05" value="{rate}" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" data-emi-rate /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Tenure (years)<input name="tenure" type="number" min="1" max="40" step="1" value="{tenure}" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" data-emi-tenure /></label>
        </div>
        {validation}
        <div class="mt-5 flex flex-wrap gap-2">
          <button type="submit" class="inline-flex h-11 items-center bg-midnight px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Recalculate</button>
          <a href="/api/emi/schedule.csv?{csv_query}" class="inline-flex h-11 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight" download>Download schedule (CSV)</a>
          <button type="button" data-emi-save class="inline-flex h-11 items-center border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">Save calculation</button>
        </div>
        <p data-emi-status class="mt-3 min-h-4 text-[10px] uppercase tracking-[0.16em] text-stone" role="status" aria-live="polite"></p>
        <p class="mt-3 text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">Illustrative arithmetic only · not financial advice · figures use fictional prices</p>
      </form>
      <div class="mt-8 overflow-x-auto">
        <h2 class="font-display text-3xl">Yearly repayment</h2>
        <table class="mt-3 w-full border-collapse"><caption class="sr-only">Year-by-year principal and interest</caption><thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Year</th><th scope="col" class="py-2 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Principal</th><th scope="col" class="py-2 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Interest</th><th scope="col" class="py-2 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Total paid</th><th scope="col" class="py-2 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Balance</th></tr></thead><tbody>{yearly_rows}</tbody></table>
      </div>
      <details class="mt-8"><summary class="cursor-pointer font-display text-2xl">First twelve months</summary><div class="mt-3 overflow-x-auto"><table class="w-full border-collapse"><caption class="sr-only">Month-by-month amortisation for the first year</caption><thead><tr class="border-b border-midnight/20"><th scope="col" class="py-2 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Month</th><th scope="col" class="py-2 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Opening</th><th scope="col" class="py-2 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">EMI</th><th scope="col" class="py-2 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Principal</th><th scope="col" class="py-2 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Interest</th><th scope="col" class="py-2 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Closing</th></tr></thead><tbody>{monthly_rows}</tbody></table></div></details>
    </div>
    <aside class="lg:col-span-5">
      <div class="sticky top-28 space-y-6">
        <div class="border border-midnight/12 bg-white p-6" data-emi-summary data-emi-wasm>
          <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Monthly EMI</p>
          <p class="mt-2 font-display text-5xl" data-emi-monthly>{monthly}</p>
          <dl class="mt-5 space-y-2 text-sm">
            <div class="flex justify-between gap-3 border-b border-midnight/10 py-1.5"><dt class="text-charcoal/55">Loan amount</dt><dd data-emi-loan>{loan}</dd></div>
            <div class="flex justify-between gap-3 border-b border-midnight/10 py-1.5"><dt class="text-charcoal/55">Down payment</dt><dd data-emi-down-amount>{down_payment}</dd></div>
            <div class="flex justify-between gap-3 border-b border-midnight/10 py-1.5"><dt class="text-charcoal/55">Total interest</dt><dd data-emi-interest>{interest}</dd></div>
            <div class="flex justify-between gap-3 border-b border-midnight/10 py-1.5"><dt class="text-charcoal/55">Total payment</dt><dd data-emi-total>{total}</dd></div>
            <div class="flex justify-between gap-3 py-1.5"><dt class="text-charcoal/55">Tenure</dt><dd>{months} months</dd></div>
          </dl>
          <div class="mt-4">
            <div class="flex items-center justify-between font-sans text-[9px] uppercase tracking-[0.16em] text-stone"><span>Principal</span><span>Interest {interest_share}%</span></div>
            <div class="mt-1.5 flex h-2 overflow-hidden bg-midnight/10"><div class="h-full bg-midnight" style="width:{principal_share}%"></div><div class="h-full bg-champagne" style="width:{interest_share}%"></div></div>
          </div>
          <p class="mt-4 text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">Zero-interest loans are supported: enter 0% and the EMI becomes principal ÷ months.</p>
        </div>
        {property_knowledge}
        <div class="border border-midnight/12 bg-white p-6">
          <h2 class="font-display text-2xl">Saved calculations</h2>
          <div data-emi-saved class="mt-3 space-y-2 text-xs leading-6 text-charcoal/60"><p>Guest calculations stay on this device. Sign in to keep a server-side copy across browsers.</p></div>
          <a href="/dashboard" class="mt-3 inline-block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight underline decoration-champagne underline-offset-4">Account dashboard</a>
        </div>
      </div>
    </aside>
  </div>
</section>
</main>"##,
        header = container(
            &format!(
                r##"{crumbs}
<div class="mt-6 grid gap-8 lg:grid-cols-12 lg:items-end">
  <div class="lg:col-span-7">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.98]">Understand the numbers.</h1><p class="mt-5 max-w-2xl text-sm leading-7 text-ivory/60">Reducing-balance EMI with unrounded intermediates, monthly and yearly schedules, a final-balance check and CSV export. Zero-interest loans are handled as a first-class case.</p></div>
  <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/40 lg:col-span-5">All figures are illustrative · fictional demonstration prices</p>
</div>"##,
                crumbs = breadcrumbs(&[("Home", "/"), ("EMI calculator", "")]),
                eyebrow = eyebrow("Elevora · Tools", "text-champagne"),
            ),
            "",
        ),
        property_options = property_options,
        price = escape(&number_label(price)),
        down = escape(&number_label(down_percent)),
        rate = escape(&number_label(annual_rate)),
        tenure = escape(&number_label(tenure)),
        validation = validation_html,
        csv_query = escape(&csv_query),
        yearly_rows = yearly_rows,
        monthly_rows = monthly_rows,
        monthly = escape(&format_inr(result.monthly_emi)),
        loan = escape(&format_inr(loan_amount)),
        down_payment = escape(&format_inr(down_payment)),
        interest = escape(&format_inr(result.total_interest)),
        total = escape(&format_inr(result.total_payment)),
        months = result.months,
        interest_share = interest_share,
        principal_share = 100.0 - interest_share,
        property_knowledge = property.map_or_else(String::new, |listing| {
            let title = listing_title(ctx.overlay, listing);
            format!(
                r##"<div class="border border-midnight/12 bg-white p-6">
  <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Selected residence</p>
  <h2 class="mt-2 font-display text-2xl">{title}</h2>
  <p class="mt-1 text-xs text-charcoal/60">{locality} · {area} · {status}</p>
  <dl class="mt-3 space-y-1.5 text-xs">
    <div class="flex justify-between gap-3"><dt class="text-charcoal/55">Price</dt><dd>{price}</dd></div>
    <div class="flex justify-between gap-3"><dt class="text-charcoal/55">₹ per sq. ft.</dt><dd>{psf}</dd></div>
  </dl>
  <div class="mt-3 flex flex-wrap gap-2">
    <a href="{path}" class="inline-flex h-9 items-center border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-midnight">View property</a>
    <a href="{visit}" class="inline-flex h-9 items-center border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-midnight">Schedule visit</a>
  </div>
</div>"##,
                title = escape(&title),
                locality = escape(listing.location().locality()),
                area = escape(&format_area(listing.area())),
                status = escape(&listing_status_label(ctx.overlay, listing)),
                price = escape(&format_inr(listing_price(ctx.overlay, listing))),
                psf = escape(&format_inr(price_per_sqft(
                    listing_price(ctx.overlay, listing),
                    listing.area()
                ))),
                path = escape(&listing.path()),
                visit = escape(&format!("/schedule-visit?property={}", listing.slug())),
            )
        }),
    );

    Page::new(
        "EMI calculator",
        "Illustrative reducing-balance EMI with monthly and yearly schedules, zero-interest support and CSV export.",
        body,
    )
    .with_canonical("/emi-calculator")
}

/// CSV export for the same query string as the calculator page.
#[must_use]
pub fn emi_csv(ctx: &Ctx<'_>) -> String {
    let price = ctx.query.number("price", EMI_DEFAULTS.0);
    let down_percent = ctx.query.number("down", EMI_DEFAULTS.1);
    let annual_rate = ctx.query.number("rate", EMI_DEFAULTS.2);
    let tenure = ctx.query.number("tenure", EMI_DEFAULTS.3);
    let down_payment = emi::calculate_down_payment(price, down_percent);
    let loan_amount = emi::clamp_loan_amount(price, down_payment);
    schedule_csv(&emi::amortization_schedule(
        loan_amount,
        annual_rate,
        tenure,
    ))
}

/// `/wishlist`
#[must_use]
pub fn wishlist(ctx: &Ctx<'_>) -> Page {
    let catalog = catalog();
    let account_ids = ctx.wishlist;
    let server_cards = account_ids
        .iter()
        .filter_map(|id| catalog.listing_by_id(id))
        .map(|listing| property_card(ctx.overlay, listing, "grid"))
        .collect::<Vec<_>>();

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">{header}</section>
<section class="bg-ivory py-14 sm:py-20">
  <div class="mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-16">
    {notice_block}
    <div data-wishlist-root data-signed-in="{signed_in}" data-max="{max}">
      <div data-wishlist-grid class="{grid_classes}">{server_cards}</div>
      <div data-wishlist-empty class="{empty_classes}">
        <p class="font-display text-3xl">Nothing saved yet.</p>
        <p class="mx-auto mt-3 max-w-lg text-sm leading-7 text-charcoal/65">Guest favourites live in this browser only; nothing is uploaded until you sign in. Open any residence and choose “Save to wishlist”.</p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <a href="/properties" class="inline-flex h-11 items-center bg-midnight px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Browse properties</a>
          <a href="/compare" class="inline-flex h-11 items-center border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Compare shortlist</a>
        </div>
      </div>
    </div>
    <div class="mt-12 grid gap-6 lg:grid-cols-3">
      <div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">Guest-first</h2><p class="mt-2 text-sm leading-7 text-charcoal/65">The shortlist is stored under <code class="bg-ivory px-1 text-[11px]">elevora-local-collection</code>. Signing in transfers it exactly once; logging out restores the guest copy untouched.</p></div>
      <div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">Shared with compare</h2><p class="mt-2 text-sm leading-7 text-charcoal/65">Up to four residences can be compared at a time. Faster and more honest than a spreadsheet, and every row links back to the property page.</p></div>
      <div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">You are in control</h2><p class="mt-2 text-sm leading-7 text-charcoal/65">Remove items with the wishlist toggle, or clear everything from the device. No data leaves the browser unless you sign in.</p></div>
    </div>
  </div>
</section>
</main>"##,
        header = container(
            &format!(
                r##"{crumbs}
<div class="mt-6">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.98]">Your saved residences.</h1><p class="mt-5 max-w-2xl text-sm leading-7 text-ivory/60">Saved residences stay on this device, or in your account when you are signed in. The guest copy is never cleared by a hydration pass.</p></div>"##,
                crumbs = breadcrumbs(&[("Home", "/"), ("Wishlist", "")]),
                eyebrow = eyebrow("Elevora · Wishlist", "text-champagne"),
            ),
            "",
        ),
        notice_block = if ctx.signed_in() {
            notice(
                "Signed in: the list below is your account copy. Guest favourites transfer once, on first sign-in.",
                "info",
            )
        } else {
            notice(
                "Guest mode: nothing is uploaded. Sign in to keep this shortlist across browsers.",
                "info",
            )
        },
        signed_in = ctx.signed_in(),
        max = MAX_COMPARE_ITEMS,
        grid_classes = if server_cards.is_empty() {
            "hidden gap-7 md:grid-cols-2 xl:grid-cols-3"
        } else {
            "grid gap-7 md:grid-cols-2 xl:grid-cols-3"
        },
        server_cards = server_cards.join(""),
        empty_classes = if server_cards.is_empty() {
            "border border-midnight/12 bg-white p-10 text-center"
        } else {
            "hidden border border-midnight/12 bg-white p-10 text-center"
        },
    );

    Page::new(
        "Wishlist",
        "Saved demonstration residences kept in the browser, or in your account after signing in.",
        body,
    )
    .with_canonical("/wishlist")
}

/// `/compare`
#[must_use]
pub fn compare(ctx: &Ctx<'_>) -> Page {
    let server_table = compare_table(ctx, ctx.compare);

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">{header}</section>
<section class="bg-ivory py-14 sm:py-20">
  <div class="mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-16">
    {notice_block}
    <div data-compare-root data-max="{max}" data-signed-in="{signed_in}">
      <div data-compare-table>{server_table}</div>
      <div data-compare-empty class="{empty_classes}">
        <p class="font-display text-3xl">Compare up to four residences.</p>
        <p class="mx-auto mt-3 max-w-lg text-sm leading-7 text-charcoal/65">Add residences from any property card or detail page. The comparison keeps price, area, configuration, locality and possession side by side.</p>
        <a href="/properties" class="mt-6 inline-flex h-11 items-center bg-midnight px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Find residences</a>
      </div>
    </div>
    <div class="mt-12 border border-midnight/12 bg-white p-6">
      <h2 class="font-display text-2xl">How comparison works</h2>
      <ul class="mt-3 grid gap-2 text-sm leading-7 text-charcoal/70 sm:grid-cols-2">
        <li>· Four residences maximum; re-adding an existing home is a no-op.</li>
        <li>· Guest comparison is separate from the wishlist but shares the device storage envelope.</li>
        <li>· Signing in transfers the guest comparison once; signing out restores it.</li>
        <li>· Every column links to the property page, EMI calculator and demo visit form.</li>
      </ul>
    </div>
  </div>
</section>
</main>"##,
        header = container(
            &format!(
                r##"{crumbs}
<div class="mt-6">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.98]">Compare with clarity.</h1><p class="mt-5 max-w-2xl text-sm leading-7 text-ivory/60">Side-by-side facts for the shortlist you are actually considering. Prices, areas and availability are the same demonstration data used everywhere else.</p></div>"##,
                crumbs = breadcrumbs(&[("Home", "/"), ("Compare", "")]),
                eyebrow = eyebrow("Elevora · Comparison", "text-champagne"),
            ),
            "",
        ),
        notice_block = if ctx.signed_in() {
            notice("Signed in: showing your account comparison.", "info")
        } else {
            notice(
                "Guest mode: comparison stays in this browser. Add up to four residences.",
                "info",
            )
        },
        max = MAX_COMPARE_ITEMS,
        signed_in = ctx.signed_in(),
        server_table = server_table,
        empty_classes = if ctx.compare.is_empty() {
            "border border-midnight/12 bg-white p-10 text-center"
        } else {
            "hidden border border-midnight/12 bg-white p-10 text-center"
        },
    );

    Page::new(
        "Compare residences",
        "Compare up to four Elevora demonstration residences side by side.",
        body,
    )
    .with_canonical("/compare")
}

fn compare_table(ctx: &Ctx<'_>, ids: &[String]) -> String {
    let catalog = catalog();
    let listings = ids
        .iter()
        .filter_map(|id| catalog.listing_by_id(id))
        .collect::<Vec<_>>();
    if listings.is_empty() {
        return String::new();
    }
    let mut rows: Vec<(&str, Vec<String>)> = Vec::new();
    rows.push((
        "Price",
        listings
            .iter()
            .map(|listing| format_inr(listing_price(ctx.overlay, *listing)))
            .collect(),
    ));
    rows.push((
        "Area",
        listings
            .iter()
            .map(|listing| format_area(listing.area()))
            .collect(),
    ));
    rows.push((
        "Price / sq. ft.",
        listings
            .iter()
            .map(|listing| {
                format_inr(price_per_sqft(
                    listing_price(ctx.overlay, *listing),
                    listing.area(),
                ))
            })
            .collect(),
    ));
    rows.push((
        "Bedrooms",
        listings
            .iter()
            .map(|listing| {
                listing
                    .bedrooms()
                    .map_or_else(|| "—".to_string(), |beds| beds.to_string())
            })
            .collect(),
    ));
    rows.push((
        "Bathrooms",
        listings
            .iter()
            .map(|listing| {
                listing
                    .bathrooms()
                    .map_or_else(|| "—".to_string(), |baths| baths.to_string())
            })
            .collect(),
    ));
    rows.push((
        "Locality",
        listings
            .iter()
            .map(|listing| listing.location().locality().to_string())
            .collect(),
    ));
    rows.push((
        "Possession",
        listings
            .iter()
            .map(|listing| listing.possession_label().to_string())
            .collect(),
    ));
    rows.push((
        "Status",
        listings
            .iter()
            .map(|listing| listing_status_label(ctx.overlay, *listing))
            .collect(),
    ));

    let headers = listings
        .iter()
        .map(|listing| {
            format!(
                r##"<th scope="col" class="min-w-[180px] border-l border-midnight/10 px-4 py-3 text-left align-top"><a href="{path}" class="font-display text-lg leading-tight text-midnight underline decoration-champagne underline-offset-4">{title}</a><p class="mt-1 font-sans text-[10px] uppercase tracking-[0.14em] text-stone">{locality}</p><button type="button" data-compare-toggle="{id}" class="mt-2 font-sans text-[9px] uppercase tracking-[0.16em] text-stone underline decoration-champagne underline-offset-4">Remove</button></th>"##,
                path = escape(&listing.path()),
                title = escape(&listing_title(ctx.overlay, *listing)),
                locality = escape(listing.location().locality()),
                id = escape(listing.id()),
            )
        })
        .collect::<String>();
    let body_rows = rows
        .iter()
        .map(|(label, cells)| {
            let cells = cells
                .iter()
                .map(|cell| {
                    format!(
                        r##"<td class="border-l border-midnight/10 px-4 py-2.5 text-sm text-charcoal/75">{}</td>"##,
                        escape(cell)
                    )
                })
                .collect::<String>();
            format!(
                r##"<tr class="border-b border-midnight/10"><th scope="row" class="py-2.5 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">{label}</th>{cells}</tr>"##,
                label = escape(label),
                cells = cells,
            )
        })
        .collect::<String>();
    let actions = listings
        .iter()
        .map(|listing| {
            format!(
                r##"<td class="border-l border-midnight/10 px-4 py-3"><div class="flex flex-col gap-1.5"><a href="{emi}" class="font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4">EMI</a><a href="{visit}" class="font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4">Schedule visit</a></div></td>"##,
                emi = escape(&format!("/emi-calculator?property={}", listing.slug())),
                visit = escape(&format!("/schedule-visit?property={}", listing.slug())),
            )
        })
        .collect::<String>();
    format!(
        r##"<div class="overflow-x-auto border border-midnight/12 bg-white"><table class="w-full border-collapse"><caption class="sr-only">Comparison of {count} selected residences</caption><thead><tr><td class="px-4 py-3 font-sans text-[10px] uppercase tracking-[0.18em] text-stone">{count} of {max}</td>{headers}</tr></thead><tbody>{body_rows}</tbody><tfoot><tr><th scope="row" class="py-3 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">Next steps</th>{actions}</tr></tfoot></table></div>"##,
        count = listings.len(),
        max = MAX_COMPARE_ITEMS,
        headers = headers,
        body_rows = body_rows,
        actions = actions,
    )
}
