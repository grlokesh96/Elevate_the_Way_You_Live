//! Authentication screens and the customer dashboard.

use elevora_core::auth::{Profile, UserRole};
use elevora_core::booking::{Booking, slot_label};
use elevora_core::store::Enquiry;

use crate::context::{Ctx, Page};
use crate::html::escape;
use crate::ui::{breadcrumbs, container, eyebrow, notice};

/// Shared shell for the auth screens.
fn auth_shell(_ctx: &Ctx<'_>, title: &str, intro: &str, form: &str, aside: &str) -> Page {
    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">
  {}
</section>
<section class="bg-ivory py-14 sm:py-20">
  <div class="mx-auto grid w-full max-w-[1200px] gap-10 px-6 sm:px-10 lg:grid-cols-12 lg:px-16">
    <div class="lg:col-span-7">{form}</div>
    <aside class="lg:col-span-5">{aside}</aside>
  </div>
</section>
</main>"##,
        container(
            &format!(
                r##"{crumbs}<div class="mt-6 max-w-2xl">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,4.6rem)] leading-[1]">{title}</h1><p class="mt-5 text-sm leading-7 text-ivory/60">{intro}</p></div>"##,
                crumbs = breadcrumbs(&[("Home", "/"), (title, "")]),
                eyebrow = eyebrow("Elevora · Account", "text-champagne"),
                title = escape(title),
                intro = escape(intro),
            ),
            "",
        ),
    );
    Page::new(title, intro, body).no_index()
}

/// `/login`
#[must_use]
pub fn login(ctx: &Ctx<'_>) -> Page {
    let next = ctx.query.value("next", "/dashboard");
    let error = ctx.query.value("error", "");
    let registered = ctx.query.value("registered", "");
    let reset = ctx.query.value("reset", "");

    let mut messages = String::new();
    if !error.is_empty() {
        messages.push_str(&notice(&error, "error"));
    }
    if !registered.is_empty() {
        messages.push_str(&notice(
            "Account created. Sign in to continue — the demo password rule applies to every new local account.",
            "success",
        ));
    }
    if !reset.is_empty() {
        messages.push_str(&notice(
            "Password updated. Sign in with your new password.",
            "success",
        ));
    }

    let form = format!(
        r##"{messages}
<form method="post" action="/login" class="space-y-4 border border-midnight/12 bg-white p-6" novalidate data-auth-form>
  <input type="hidden" name="next" value="{next}" />
  <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Email<input type="email" name="email" autocomplete="email" required class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
  <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Password<input type="password" name="password" autocomplete="current-password" required minlength="8" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <button type="submit" class="inline-flex h-11 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Sign in</button>
    <a href="/forgot-password" class="font-sans text-[10px] uppercase tracking-[0.16em] text-charcoal/60 underline decoration-champagne underline-offset-4">Forgot password?</a>
  </div>
  <p class="text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">Local demo accounts only · no email is sent · identities are verified server-side</p>
</form>
<p class="mt-4 text-sm text-charcoal/60">New here? <a href="/register?next={next}" class="text-midnight underline decoration-champagne underline-offset-4">Create a demo account</a></p>"##,
        messages = messages,
        next = escape(&next),
    );

    let aside = r##"<div class="space-y-5">
  <div class="border border-midnight/12 bg-white p-6">
    <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Demonstration credentials</p>
    <p class="mt-2 text-sm leading-7 text-charcoal/70">Use a seeded account to explore dashboards and admin tools. These exist only in the local demo store.</p>
    <dl class="mt-4 space-y-2 font-sans text-[11px]">
      <div><dt class="uppercase tracking-[0.14em] text-stone">Customer</dt><dd class="text-midnight">demo.customer@elevora.example</dd></div>
      <div><dt class="uppercase tracking-[0.14em] text-stone">Admin</dt><dd class="text-midnight">demo.admin@elevora.example</dd></div>
      <div><dt class="uppercase tracking-[0.14em] text-stone">Password</dt><dd class="text-midnight">DemoElevora!2026</dd></div>
    </dl>
    <p class="mt-4 text-[10px] uppercase tracking-[0.14em] text-stone">Guest wishlist and comparison transfer exactly once on first sign-in</p>
  </div>
  <div class="border border-champagne/40 bg-champagne/10 p-6">
    <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-midnight">Two data planes</p>
    <p class="mt-2 text-sm leading-7 text-charcoal/75">Local demo accounts live in the server's JSON store and are isolated from any Supabase project. Configured deployments keep user data behind authenticated row-level security; the browser never receives a database key.</p>
  </div>
</div>"##.to_string();

    auth_shell(
        ctx,
        "Your Elevora, personally.",
        "Sign in to see your shortlist, saved calculations, demonstration visits and enquiries.",
        &form,
        &aside,
    )
}

/// `/register`
#[must_use]
pub fn register(ctx: &Ctx<'_>) -> Page {
    let next = ctx.query.value("next", "/dashboard");
    let error = ctx.query.value("error", "");
    let form = format!(
        r##"{error_block}
<form method="post" action="/register" class="space-y-4 border border-midnight/12 bg-white p-6" novalidate>
  <input type="hidden" name="next" value="{next}" />
  <div class="grid gap-4 sm:grid-cols-2">
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60 sm:col-span-2">Full name<input name="fullName" autocomplete="name" required minlength="2" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Email<input type="email" name="email" autocomplete="email" required class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Phone (optional)<input name="phone" autocomplete="tel" inputmode="tel" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60 sm:col-span-2">Password<input type="password" name="password" autocomplete="new-password" required minlength="8" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
    <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60 sm:col-span-2">Confirm password<input type="password" name="confirmPassword" autocomplete="new-password" required minlength="8" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
  </div>
  <p class="text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">Password: at least 8 characters. All accounts created here are local demonstrations and are never emailed.</p>
  <button type="submit" class="inline-flex h-11 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Create account</button>
</form>
<p class="mt-4 text-sm text-charcoal/60">Already registered? <a href="/login?next={next}" class="text-midnight underline decoration-champagne underline-offset-4">Sign in</a></p>"##,
        error_block = if error.is_empty() {
            String::new()
        } else {
            notice(&error, "error")
        },
        next = escape(&next),
    );
    let aside = format!(
        r##"<div class="space-y-5">
  <div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">What signing up changes</h2><ul class="mt-3 space-y-2 text-sm leading-7 text-charcoal/70"><li>· Your guest shortlist, comparison and recently-viewed list transfer once.</li><li>· Demonstration visits and enquiries become visible in your dashboard.</li><li>· Nothing is emailed, texted or shared with a third party.</li></ul></div>
  <div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">Isolation</h2><p class="mt-2 text-sm leading-7 text-charcoal/70">Profiles, bookings and enquiries are scoped by user id {role_note}. Admin screens re-verify the role on every request rather than trusting the browser.</p></div>
</div>"##,
        role_note = "on the server",
    );
    auth_shell(
        ctx,
        "Create your account.",
        "A local demonstration account keeps your shortlist, visits and calculations together.",
        &form,
        &aside,
    )
}

/// `/forgot-password`
#[must_use]
pub fn forgot(ctx: &Ctx<'_>) -> Page {
    let token = ctx.query.value("token", "");
    let error = ctx.query.value("error", "");
    let staged = ctx.query.value("staged", "");
    let form = if token.is_empty() {
        format!(
            r##"{error_block}
<form method="post" action="/forgot-password" class="space-y-4 border border-midnight/12 bg-white p-6">
  <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Email<input type="email" name="email" autocomplete="email" required class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
  <button type="submit" class="inline-flex h-11 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Create reset link</button>
  <p class="text-[10px] leading-5 uppercase tracking-[0.14em] text-stone">No email is sent. In local demo mode the single-use reset link appears on the next screen and is also written to the server log.</p>
</form>"##,
            error_block = if error.is_empty() {
                String::new()
            } else {
                notice(&error, "error")
            },
        )
    } else {
        format!(
            r##"{staged_block}
<form method="post" action="/forgot-password" class="space-y-4 border border-midnight/12 bg-white p-6">
  <input type="hidden" name="token" value="{token}" />
  <p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Single-use reset token</p>
  <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">New password<input type="password" name="password" autocomplete="new-password" required minlength="8" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
  <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Confirm password<input type="password" name="confirmPassword" autocomplete="new-password" required minlength="8" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
  {error_block}
  <button type="submit" class="inline-flex h-11 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Set new password</button>
</form>"##,
            staged_block = if staged.is_empty() {
                notice(
                    "Token accepted. It can be used once and expires with the account store.",
                    "info",
                )
            } else {
                notice(
                    "Reset token created. Choose a new password below; the token is invalidated as soon as it is used.",
                    "success",
                )
            },
            error_block = if error.is_empty() {
                String::new()
            } else {
                notice(&error, "error")
            },
            token = escape(&token),
        )
    };
    let aside = r##"<div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">Why no email?</h2><p class="mt-2 text-sm leading-7 text-charcoal/70">Sending mail would require a provider and real notifications, which this demonstration deliberately avoids. Tokens are generated server-side, single-use, and never leave the local store.</p><p class="mt-3 text-[10px] uppercase tracking-[0.14em] text-stone">Unknown addresses receive the same response as known ones</p></div>"##.to_string();
    auth_shell(
        ctx,
        "Reset your password.",
        "Generate a single-use reset token for a local demonstration account.",
        &form,
        &aside,
    )
}

/// `/dashboard` — the signed-in customer overview.
#[must_use]
pub fn dashboard(ctx: &Ctx<'_>, bookings: &[Booking], enquiries: &[Enquiry]) -> Page {
    let profile = signed_in_profile(ctx);
    let role = profile.role;
    let upcoming = bookings
        .iter()
        .filter(|booking| booking.status.is_active())
        .collect::<Vec<_>>();
    let bookings_html = if bookings.is_empty() {
        r##"<p class="text-sm leading-7 text-charcoal/60">No demonstration visits yet. <a class="text-midnight underline decoration-champagne underline-offset-4" href="/schedule-visit">Schedule one</a> to see it here.</p>"##.to_string()
    } else {
        bookings
            .iter()
            .map(|booking| {
                format!(
                    r##"<li class="border-b border-midnight/10 py-3"><div class="flex flex-wrap items-baseline justify-between gap-2"><p class="font-sans text-[11px] uppercase tracking-[0.14em] text-midnight">{reference}</p><span class="font-sans text-[9px] uppercase tracking-[0.16em] text-stone">{status}</span></div><p class="mt-1 text-sm text-charcoal/75">{date} · {slot} · {visit_type}</p><p class="text-xs text-charcoal/55">{property} · {visitors} visitor(s)</p><div class="mt-2 flex flex-wrap gap-2"><a class="font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4" href="/dashboard/bookings">Manage</a><form method="post" action="/dashboard/bookings/cancel"><input type="hidden" name="bookingId" value="{id}" /><button type="submit" class="font-sans text-[9px] uppercase tracking-[0.16em] text-red-900/70 underline decoration-red-900/30 underline-offset-4">Cancel</button></form></div></li>"##,
                    reference = escape(&booking.reference),
                    status = escape(booking.status.as_str()),
                    date = escape(&booking.preferred_date),
                    slot = escape(&slot_label(&booking.time_slot)),
                    visit_type = escape(&booking.visit_type),
                    property = escape(&booking.property_title),
                    visitors = booking.visitors,
                    id = escape(&booking.id),
                )
            })
            .collect::<String>()
    };
    let enquiries_html = if enquiries.is_empty() {
        String::from(
            r##"<p class="text-sm leading-7 text-charcoal/60">No enquiries yet. The contact page writes them to this local store, never to an agent.</p>"##,
        )
    } else {
        enquiries
            .iter()
            .map(|enquiry| {
                format!(
                    r##"<li class="border-b border-midnight/10 py-3"><div class="flex flex-wrap items-baseline justify-between gap-2"><p class="font-sans text-[11px] uppercase tracking-[0.14em] text-midnight">{reference}</p><span class="font-sans text-[9px] uppercase tracking-[0.16em] text-stone">{status}</span></div><p class="mt-1 text-sm text-charcoal/75">{summary}</p><p class="text-xs text-charcoal/55">{kind} · {created}</p></li>"##,
                    reference = escape(&enquiry.reference),
                    status = escape(&enquiry.status),
                    summary = escape(&enquiry.summary),
                    kind = escape(&enquiry.kind),
                    created = escape(&enquiry.created_at),
                )
            })
            .collect::<String>()
    };

    let collections = format!(
        r##"<div class="grid gap-4 sm:grid-cols-3">
  <div class="border border-midnight/12 bg-white p-5"><p class="font-sans text-[10px] uppercase tracking-[0.18em] text-stone">Wishlist</p><p class="mt-1 font-display text-4xl">{wishlist}</p><a class="mt-2 inline-block font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4" href="/wishlist">Open</a></div>
  <div class="border border-midnight/12 bg-white p-5"><p class="font-sans text-[10px] uppercase tracking-[0.18em] text-stone">Comparison</p><p class="mt-1 font-display text-4xl">{compare}</p><a class="mt-2 inline-block font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4" href="/compare">Open</a></div>
  <div class="border border-midnight/12 bg-white p-5"><p class="font-sans text-[10px] uppercase tracking-[0.18em] text-stone">Upcoming visits</p><p class="mt-1 font-display text-4xl">{upcoming}</p><a class="mt-2 inline-block font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4" href="/dashboard/bookings">Manage</a></div>
</div>"##,
        wishlist = ctx.wishlist.len(),
        compare = ctx.compare.len(),
        upcoming = upcoming.len(),
    );

    let admin_link = if role == UserRole::Admin {
        r##"<a href="/admin" class="inline-flex h-11 items-center bg-champagne px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Open admin console</a>"##.to_string()
    } else {
        String::new()
    };

    let name = escape(&profile.full_name);
    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">
  <div class="mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-16">
    <nav aria-label="Breadcrumb" class="font-sans text-[10px] uppercase tracking-[0.18em] text-ivory/50"><a href="/" class="hover:text-champagne">Home</a> / <span>Dashboard</span></nav>
    <div class="mt-6 flex flex-wrap items-end justify-between gap-6">
      <div><p class="font-sans text-[11px] uppercase tracking-[0.3em] text-champagne">Your account · {role_label}</p><h1 class="mt-4 font-display text-[clamp(2.6rem,6vw,4.6rem)] leading-[1]">{name}</h1><p class="mt-3 text-sm text-ivory/60">{email} · signed in on this device</p></div>
      <div class="flex flex-wrap gap-3"><a href="/dashboard/settings" class="inline-flex h-11 items-center border border-white/25 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Settings</a><form method="post" action="/logout"><button type="submit" class="inline-flex h-11 items-center border border-white/25 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Sign out</button></form>{admin_link}</div>
    </div>
  </div>
</section>
<section class="bg-ivory py-12 sm:py-16">
  <div class="mx-auto w-full max-w-[1440px] space-y-8 px-6 sm:px-10 lg:px-16">
    {collections}
    <div class="grid gap-6 lg:grid-cols-2">
      <div class="border border-midnight/12 bg-white p-6"><div class="flex items-center justify-between"><h2 class="font-display text-2xl">Demonstration visits</h2><a class="font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4" href="/schedule-visit">New visit</a></div><ul class="mt-3">{bookings}</ul></div>
      <div class="border border-midnight/12 bg-white p-6"><div class="flex items-center justify-between"><h2 class="font-display text-2xl">Enquiries</h2><a class="font-sans text-[9px] uppercase tracking-[0.16em] text-midnight underline decoration-champagne underline-offset-4" href="/contact">Contact</a></div><ul class="mt-3">{enquiries}</ul></div>
    </div>
    <div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">Visitor preferences</h2><p class="mt-2 text-sm leading-7 text-charcoal/70">Guest favourites were transferred once when you first signed in. Signing out restores the guest copy unchanged, so a shared device keeps working without an account.</p><p class="mt-3 text-[10px] uppercase tracking-[0.14em] text-stone">Account data is scoped to your user id and verified on every request</p></div>
  </div>
</section>
</main>"##,
        role_label = escape(role_label(role)),
        name = name,
        email = escape(&profile.email),
        admin_link = admin_link,
        collections = collections,
        bookings = bookings_html,
        enquiries = enquiries_html,
    );

    Page::new(
        "Dashboard",
        "Your demonstrations visits, enquiries and saved collections.",
        body,
    )
    .no_index()
}

/// `/dashboard/settings`
#[must_use]
pub fn settings(ctx: &Ctx<'_>, saved: bool, error: &str) -> Page {
    let profile = signed_in_profile(ctx);
    let status = if error.is_empty() {
        if saved {
            notice("Profile updated.", "success")
        } else {
            String::new()
        }
    } else {
        notice(error, "error")
    };
    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">
  {}
</section>
<section class="bg-ivory py-14 sm:py-20">
  <div class="mx-auto grid w-full max-w-[1200px] gap-8 px-6 sm:px-10 lg:grid-cols-12 lg:px-16">
    <div class="lg:col-span-7">
      {status}
      <form method="post" action="/dashboard/settings" class="space-y-4 border border-midnight/12 bg-white p-6">
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60 sm:col-span-2">Full name<input name="fullName" value="{name}" required minlength="2" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Email<input value="{email}" readonly class="h-11 border border-midnight/15 bg-midnight/5 px-3 font-sans text-sm normal-case tracking-normal text-charcoal/60" /></label>
          <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Phone<input name="phone" value="{phone}" inputmode="tel" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
        </div>
        <button type="submit" class="inline-flex h-11 items-center bg-midnight px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory">Save profile</button>
        <p class="text-[10px] uppercase tracking-[0.14em] text-stone">Email changes are out of scope in demo mode</p>
      </form>
      <form method="post" action="/dashboard/settings/password" class="mt-6 space-y-4 border border-midnight/12 bg-white p-6">
        <h2 class="font-display text-2xl">Change password</h2>
        <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">Current password<input type="password" name="currentPassword" autocomplete="current-password" required class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
        <label class="flex flex-col gap-2 font-sans text-[10px] uppercase tracking-[0.18em] text-charcoal/60">New password<input type="password" name="newPassword" autocomplete="new-password" required minlength="8" class="h-11 border border-midnight/15 bg-ivory px-3 font-sans text-sm normal-case tracking-normal" /></label>
        <button type="submit" class="inline-flex h-11 items-center border border-midnight/20 px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">Update password</button>
      </form>
    </div>
    <aside class="lg:col-span-5">
      <div class="space-y-5">
        <div class="border border-midnight/12 bg-white p-6"><p class="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">Session</p><dl class="mt-3 space-y-2 text-sm"><div class="flex justify-between gap-3"><dt class="text-charcoal/55">Role</dt><dd>{role}</dd></div><div class="flex justify-between gap-3"><dt class="text-charcoal/55">Member since</dt><dd>{since}</dd></div></dl><form method="post" action="/logout" class="mt-4"><button type="submit" class="inline-flex h-10 items-center border border-midnight/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-midnight">Sign out</button></form></div>
        <div class="border border-champagne/40 bg-champagne/10 p-6"><h2 class="font-display text-2xl">Privacy</h2><p class="mt-2 text-sm leading-7 text-charcoal/70">Profile edits are written to the local demo store. In a configured Supabase deployment the same fields are written with your own access token under row-level security.</p></div>
      </div>
    </aside>
  </div>
</section>
</main>"##,
        container(
            &format!(
                r##"{crumbs}<div class="mt-6">{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.4rem,5vw,4rem)] leading-[1]">Account settings.</h1></div>"##,
                crumbs =
                    breadcrumbs(&[("Home", "/"), ("Dashboard", "/dashboard"), ("Settings", "")]),
                eyebrow = eyebrow("Elevora · Account", "text-champagne"),
            ),
            "",
        ),
        status = status,
        name = escape(&profile.full_name),
        email = escape(&profile.email),
        phone = escape(profile.phone.as_deref().unwrap_or("")),
        role = escape(role_label(profile.role)),
        since = escape(&profile.created_at),
    );
    Page::new(
        "Account settings",
        "Update your demonstration profile.",
        body,
    )
    .no_index()
}

/// `/dashboard/bookings` — full visit management for the signed-in customer.
#[must_use]
pub fn bookings_page(
    ctx: &Ctx<'_>,
    bookings: &[Booking],
    slots: &[elevora_core::booking::SlotAvailability],
    date: &str,
    error: &str,
) -> Page {
    let _ = ctx;
    let manageable = bookings
        .iter()
        .filter(|booking| booking.status.is_active())
        .map(|booking| {
            format!(
                r##"<li class="border-b border-midnight/10 py-4">
  <div class="flex flex-wrap items-baseline justify-between gap-2"><p class="font-sans text-[11px] uppercase tracking-[0.14em] text-midnight">{reference}</p><span class="font-sans text-[9px] uppercase tracking-[0.16em] text-stone">{status}</span></div>
  <p class="mt-1 text-sm text-charcoal/75">{title} · {date} · {slot}</p>
  <p class="text-xs text-charcoal/55">{visit_type} · {visitors} visitor(s) · {phone}</p>
  <div class="mt-3 flex flex-wrap items-end gap-3">
    <form method="post" action="/dashboard/bookings/reschedule" class="flex flex-wrap items-end gap-2">
      <input type="hidden" name="bookingId" value="{id}" />
      <label class="flex flex-col gap-1 font-sans text-[9px] uppercase tracking-[0.14em] text-stone">New date<input type="date" name="date" value="{date}" min="{date}" class="h-9 border border-midnight/15 bg-ivory px-2 font-sans text-xs" /></label>
      <label class="flex flex-col gap-1 font-sans text-[9px] uppercase tracking-[0.14em] text-stone">Slot<select name="timeSlot" class="h-9 border border-midnight/15 bg-ivory px-2 font-sans text-xs">{slot_options}</select></label>
      <button type="submit" class="h-9 border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-midnight">Reschedule</button>
    </form>
    <form method="post" action="/dashboard/bookings/cancel"><input type="hidden" name="bookingId" value="{id}" /><button type="submit" class="h-9 border border-red-900/30 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-red-900/80">Cancel visit</button></form>
  </div>
</li>"##,
                reference = escape(&booking.reference),
                status = escape(booking.status.as_str()),
                title = escape(&booking.property_title),
                date = escape(&booking.preferred_date),
                slot = escape(&slot_label(&booking.time_slot)),
                visit_type = escape(&booking.visit_type),
                visitors = booking.visitors,
                phone = escape(&booking.phone),
                id = escape(&booking.id),
                slot_options = slots
                    .iter()
                    .map(|slot| format!(
                        r##"<option value="{id}"{disabled}>{label}{suffix}</option>"##,
                        id = escape(&slot.time_slot),
                        label = escape(&slot_label(&slot.time_slot)),
                        suffix = if slot.available == 0 { " · full" } else { "" },
                        disabled = if slot.available == 0 { " disabled" } else { "" },
                    ))
                    .collect::<String>(),
            )
        })
        .collect::<String>();
    let history = bookings
        .iter()
        .filter(|booking| !booking.status.is_active())
        .map(|booking| {
            format!(
                r##"<li class="flex flex-wrap items-baseline justify-between gap-2 border-b border-midnight/10 py-2 text-xs"><span class="text-charcoal/70">{reference} · {title}</span><span class="font-sans uppercase tracking-[0.14em] text-stone">{status} · {date}</span></li>"##,
                reference = escape(&booking.reference),
                title = escape(&booking.property_title),
                status = escape(booking.status.as_str()),
                date = escape(&booking.preferred_date),
            )
        })
        .collect::<String>();

    let body = format!(
        r##"<main id="main-content">
<section class="bg-midnight pb-14 pt-32 text-ivory sm:pt-40">{}</section>
<section class="bg-ivory py-12 sm:py-16">
  <div class="mx-auto w-full max-w-[1200px] px-6 sm:px-10 lg:px-16">
    {error_block}
    <div class="grid gap-6 lg:grid-cols-12">
      <div class="lg:col-span-7 border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">Upcoming demonstration visits</h2><ul class="mt-3">{manageable}</ul>{empty}</div>
      <aside class="lg:col-span-5 space-y-5">
        <div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">Availability on {date}</h2><ul class="mt-3 space-y-1 text-xs">{availability}</ul><p class="mt-3 text-[10px] uppercase tracking-[0.14em] text-stone">Asia/Kolkata · Sundays closed · one demonstration seat left per slot shown</p></div>
        <div class="border border-midnight/12 bg-white p-6"><h2 class="font-display text-2xl">History</h2><ul class="mt-3">{history}</ul>{history_empty}</div>
      </aside>
    </div>
  </div>
</section>
</main>"##,
        container(
            &format!(
                r##"{crumbs}<div class="mt-6 flex flex-wrap items-end justify-between gap-4"><div>{eyebrow}<h1 class="mt-4 font-display text-[clamp(2.4rem,5vw,4rem)] leading-[1]">Demonstration visits.</h1></div><a href="/schedule-visit" class="inline-flex h-11 items-center bg-champagne px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight">New visit</a></div>"##,
                crumbs = breadcrumbs(&[("Home", "/"), ("Dashboard", "/dashboard"), ("Visits", "")]),
                eyebrow = eyebrow("Elevora · Visits", "text-champagne"),
            ),
            "",
        ),
        error_block = if error.is_empty() { String::new() } else { notice(error, "error") },
        manageable = if manageable.is_empty() {
            String::from(r##"<li class="py-3 text-sm text-charcoal/60">No upcoming visits.</li>"##)
        } else {
            manageable
        },
        empty = "",
        date = escape(date),
        availability = slots
            .iter()
            .map(|slot| format!(
                r##"<li class="flex justify-between gap-3 border-b border-midnight/10 py-1"><span>{label}</span><span class="font-sans text-stone">{remaining} left</span></li>"##,
                label = escape(&slot_label(&slot.time_slot)),
                remaining = slot.available,
            ))
            .collect::<String>(),
        history = if history.is_empty() {
            String::from(r##"<li class="py-2 text-xs text-charcoal/55">Nothing archived yet.</li>"##)
        } else {
            history
        },
        history_empty = "",
    );
    Page::new(
        "Demonstration visits",
        "Reschedule or cancel a demonstration visit.",
        body,
    )
    .no_index()
}

/// Minimal profile projection used by these pages.
fn signed_in_profile(ctx: &Ctx<'_>) -> Profile {
    ctx.profile.clone().unwrap_or_else(|| Profile {
        id: "guest".to_string(),
        email: String::new(),
        full_name: "Guest".to_string(),
        phone: None,
        role: UserRole::Customer,
        avatar_url: None,
        email_verified: false,
        is_demo: true,
        created_at: String::new(),
        updated_at: String::new(),
    })
}

fn role_label(role: UserRole) -> &'static str {
    match role {
        UserRole::Admin => "Administrator",
        UserRole::Customer => "Customer",
    }
}
