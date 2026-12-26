//! Shared layout and design-system components.
//!
//! Class names mirror the Tailwind components in `src/components` so the same
//! design tokens (midnight / charcoal / champagne / ivory, Cormorant Garamond +
//! Inter) carry over unchanged.

use elevora_core::catalog::catalog;

use crate::context::Ctx;
use crate::html::{Html, classes, escape};

/// Original Elevora mark: an architectural arch framing an abstract E.
#[must_use]
pub fn logo(compact: bool) -> String {
    let wordmark = if compact {
        String::new()
    } else {
        r##"<span class="flex flex-col leading-none"><span class="font-sans text-[15px] font-medium tracking-[0.34em] text-ivory">ELEVORA</span><span class="mt-1.5 font-sans text-[8px] tracking-[0.3em] text-stone">HYDERABAD</span></span>"##.to_string()
    };
    format!(
        r##"<a href="/" aria-label="Elevora — home" class="group inline-flex items-center gap-3"><svg aria-hidden="true" viewBox="0 0 40 40" fill="none" class="h-9 w-9 shrink-0 text-champagne transition-transform duration-500 group-hover:-translate-y-0.5"><path d="M7 34V18.5C7 11.6 12.6 6 19.5 6h1C27.4 6 33 11.6 33 18.5V34" stroke="currentColor" stroke-width="1.4"/><path d="M13.5 29.5V15.5h13M13.5 22.5h9M13.5 29.5h13" stroke="currentColor" stroke-width="1.4"/><path d="M4 34h32" stroke="currentColor" stroke-width="1.4"/></svg>{wordmark}</a>"##
    )
}

#[must_use]
pub fn container(inner: &str, extra: &str) -> String {
    format!(
        r##"<div class="{}">{inner}</div>"##,
        classes(&[
            "mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-16",
            extra
        ])
    )
}

#[must_use]
pub fn section_heading(
    eyebrow: Option<&str>,
    title: &str,
    description: Option<&str>,
    light: bool,
) -> String {
    let eyebrow = eyebrow.map_or_else(String::new, |eyebrow| {
        format!(
            r##"<p class="mb-5 font-sans text-[11px] font-semibold uppercase tracking-[0.32em] {}">{}</p>"##,
            if light { "text-champagne" } else { "text-stone" },
            escape(eyebrow)
        )
    });
    let description = description.map_or_else(String::new, |description| {
        format!(
            r##"<p class="mt-6 max-w-2xl text-base leading-8 sm:text-lg {}">{}</p>"##,
            if light {
                "text-ivory/70"
            } else {
                "text-charcoal/70"
            },
            escape(description)
        )
    });
    format!(
        r##"<div class="max-w-3xl">{eyebrow}<h2 class="font-display text-4xl leading-[1.05] [text-wrap:balance] sm:text-5xl lg:text-6xl {}">{}</h2>{description}</div>"##,
        if light { "text-ivory" } else { "text-midnight" },
        escape(title)
    )
}

/// Button variants and sizes from `src/components/ui/button.tsx`.
#[must_use]
pub fn button(href: &str, label: &str, variant: &str, size: &str) -> String {
    let variant_class = match variant {
        "outline" => {
            "border border-white/30 bg-transparent text-white hover:border-champagne hover:text-champagne"
        }
        "dark" => "bg-midnight text-ivory hover:bg-charcoal",
        "ghost" => "text-ivory hover:text-champagne",
        "light" => "border border-midnight/20 bg-white text-midnight hover:border-midnight",
        _ => "bg-champagne text-midnight hover:bg-[#dec391]",
    };
    let size_class = match size {
        "sm" => "h-10 px-5",
        "lg" => "h-14 px-9",
        _ => "h-12 px-7",
    };
    format!(
        r##"<a href="{}" class="{}">{}</a>"##,
        escape(href),
        classes(&[
            "inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 focus-visible:ring-offset-midnight",
            variant_class,
            size_class
        ]),
        escape(label)
    )
}

#[must_use]
pub fn submit_button(label: &str, variant: &str) -> String {
    let variant_class = match variant {
        "outline" => {
            "border border-white/30 bg-transparent text-white hover:border-champagne hover:text-champagne"
        }
        "dark" => "bg-midnight text-ivory hover:bg-charcoal",
        _ => "bg-champagne text-midnight hover:bg-[#dec391]",
    };
    format!(
        r##"<button type="submit" class="{}">{}</button>"##,
        classes(&[
            "inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap px-7 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne disabled:opacity-50",
            variant_class
        ]),
        escape(label)
    )
}

#[must_use]
pub fn eyebrow(text: &str, tone: &str) -> String {
    format!(
        r##"<p class="font-sans text-[11px] font-semibold uppercase tracking-[0.32em] {}">{}</p>"##,
        tone,
        escape(text)
    )
}

#[must_use]
pub fn display_heading(text: &str, class: &str) -> String {
    format!(r##"<h1 class="{}">{}</h1>"##, escape(class), escape(text))
}

/// Branded demonstration banner shown on every page.
#[must_use]
pub fn demo_badge(label: &str) -> String {
    format!(
        r##"<span class="bg-midnight/85 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-champagne backdrop-blur-sm">{}</span>"##,
        escape(label)
    )
}

/// Skeleton-free notice block used by legal pages and dashboards.
#[must_use]
pub fn notice(text: &str, tone: &str) -> String {
    let tone = match tone {
        "warning" => "border-champagne/40 bg-champagne/10 text-midnight",
        "dark" => "border-white/12 bg-white/[0.035] text-ivory/70",
        _ => "border-midnight/12 bg-white text-charcoal/75",
    };
    format!(
        r##"<p class="{}" role="note">{}</p>"##,
        classes(&["border px-5 py-4 text-xs leading-6", tone]),
        escape(text)
    )
}

/// Renders the header, including the mobile navigation dialog.
#[must_use]
pub fn header(ctx: &Ctx<'_>) -> String {
    let catalog = catalog();
    let mut buffer = String::new();
    buffer.push_str(
        r##"<div id="elevora-announcement" class="relative z-[60] hidden bg-champagne px-4 py-2 text-center font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-midnight sm:block">Demonstration website — all properties and contact details are fictional.</div>"##,
    );

    let mut nav = String::new();
    for link in catalog.nav_links() {
        let href = link.s("href");
        let active = ctx.path == href;
        nav.push_str(&format!(
            r##"<li><a href="{}" {}class="font-sans text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-300 {}">{}</a></li>"##,
            escape(href),
            if active { "aria-current=\"page\" " } else { "" },
            if active { "text-champagne" } else { "text-ivory/75 hover:text-champagne" },
            escape(link.s("label"))
        ));
    }

    let account_link = if ctx.signed_in() {
        r##"<a href="/dashboard" class="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ivory/75 transition-colors hover:text-champagne">Dashboard</a>"##
    } else {
        r##"<a href="/login" class="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ivory/75 transition-colors hover:text-champagne">Login</a>"##
    };

    let mut mobile_nav = String::new();
    for link in catalog.nav_links() {
        let href = link.s("href");
        let active = ctx.path == href;
        mobile_nav.push_str(&format!(
            r##"<li class="border-b border-white/10"><a href="{}" {} class="block py-5 font-display text-4xl transition-colors {}">{}</a></li>"##,
            escape(href),
            if active { "aria-current=\"page\"" } else { "" },
            if active { "text-champagne" } else { "text-ivory hover:text-champagne" },
            escape(link.s("label"))
        ));
    }

    buffer.push_str(&format!(
        r##"<header id="elevora-header" class="sticky inset-x-0 top-0 z-50 -mb-20 h-20 border-b border-transparent bg-transparent transition-[translate,background-color,border-color] duration-200 focus-within:translate-y-0" data-header>
  <div class="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between px-6 sm:px-10 xl:px-4 2xl:px-10">
    <div data-nav-close>{logo}</div>
    <nav aria-label="Primary navigation" class="hidden xl:block"><ul class="flex items-center gap-2 2xl:gap-5">{nav}</ul></nav>
    <div class="hidden items-center gap-2 2xl:gap-4 xl:flex">
      {account_link}
      {schedule}
      {residences}
    </div>
    <button type="button" data-nav-toggle class="inline-flex h-11 w-11 items-center justify-center text-ivory transition-colors hover:text-champagne focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne xl:hidden" aria-label="Open navigation menu" aria-expanded="false" aria-controls="mobile-navigation">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" class="h-6 w-6"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
    </button>
  </div>
  <div id="mobile-navigation" role="dialog" aria-modal="true" aria-label="Mobile navigation" class="absolute inset-x-0 top-20 hidden h-[calc(100dvh-5rem)] border-t border-white/10 bg-midnight xl:hidden">
    <div class="flex h-full flex-col overflow-y-auto overscroll-contain px-6 pb-10 pt-6 sm:px-10">
      <nav aria-label="Mobile primary navigation"><ul>{mobile_nav}</ul></nav>
      <div class="mt-10 grid gap-3">
        {mobile_cta}
        <a href="{}" class="inline-flex h-14 items-center justify-center border border-white/30 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-white">{}</a>
      </div>
      <div class="mt-auto pt-12">
        <p class="font-sans text-[10px] uppercase tracking-[0.28em] text-stone">Hyderabad, India</p>
        <p class="mt-3 max-w-xs text-xs leading-6 text-ivory/50">Demonstration website. All residences and data are fictional.</p>
      </div>
    </div>
  </div>
</header>"##,
        escape(if ctx.signed_in() { "/dashboard" } else { "/login" }),
        escape(if ctx.signed_in() { "My Dashboard" } else { "Login / Register" }),
        logo = logo(false),
        nav = nav,
        account_link = account_link,
        schedule = button("/schedule-visit", "Schedule a Visit", "outline", "sm"),
        residences = button("/#residences", "View Residences", "outline", "sm"),
        mobile_nav = mobile_nav,
        mobile_cta = button("/#residences", "View Residences", "default", "lg"),
    ));
    buffer
}

/// Renders the footer with the five navigation columns.
#[must_use]
pub fn footer(year: i32) -> String {
    let catalog = catalog();
    let mut explore = String::new();
    for link in catalog.nav_links() {
        explore.push_str(&format!(
            r##"<li><a href="{}" class="text-sm text-ivory/65 transition-colors hover:text-champagne">{}</a></li>"##,
            escape(link.s("href")),
            escape(link.s("label"))
        ));
    }
    for link in catalog.home_section_links() {
        explore.push_str(&format!(
            r##"<li><a href="{}" class="text-sm text-ivory/65 transition-colors hover:text-champagne">{}</a></li>"##,
            escape(link.s("href")),
            escape(link.s("label"))
        ));
    }
    let mut tools = String::new();
    for link in catalog.tool_links() {
        tools.push_str(&format!(
            r##"<li><a href="{}" class="font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-ivory/75 transition-colors hover:text-champagne">{}</a></li>"##,
            escape(link.s("href")),
            escape(link.s("label"))
        ));
    }
    let mut legal = String::new();
    for link in catalog.legal_links() {
        legal.push_str(&format!(
            r##"<li><a href="{}" class="text-sm text-ivory/65 transition-colors hover:text-champagne">{}<span class="ml-2 text-[9px] uppercase tracking-[0.2em] text-stone">Draft</span></a></li>"##,
            escape(link.s("href")),
            escape(link.s("label"))
        ));
    }
    let site = catalog.site();
    format!(
        r##"<footer class="bg-midnight text-ivory">
  <div class="mx-auto w-full max-w-[1440px] px-6 py-16 sm:px-10 sm:py-20 lg:px-16">
    <div class="grid gap-14 lg:grid-cols-12 lg:gap-10">
      <div class="max-w-sm lg:col-span-3">
        {logo}
        <p class="mt-7 font-display text-3xl leading-snug text-ivory">{tagline}</p>
        <p class="mt-5 text-sm leading-7 text-ivory/55">Architecture-led residences in {location}. A fictional brand experience created for demonstration, with 15 sample homes and procedural 3D architecture.</p>
        <a href="/#residences" class="mt-7 inline-flex border-b border-champagne pb-2 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne transition-colors hover:text-ivory">View Residences</a>
      </div>
      <nav aria-label="Footer navigation" class="lg:col-span-2">
        <h2 class="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">Explore</h2>
        <ul class="mt-6 space-y-4">{explore}</ul>
      </nav>
      <nav aria-label="Property tools" class="lg:col-span-2">
        <h2 class="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">Guest tools</h2>
        <ul class="mt-6 space-y-4">{tools}
          <li><a href="/schedule-visit" class="font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-ivory/75 transition-colors hover:text-champagne">Schedule a Visit</a></li>
          <li><a href="/admin" class="font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-ivory/75 transition-colors hover:text-champagne">Admin Dashboard</a></li>
        </ul>
        <p class="mt-8 max-w-[16rem] text-xs leading-6 text-ivory/40">Guest choices are stored on this device only. No account is required.</p>
      </nav>
      <nav aria-label="Legal navigation" class="lg:col-span-2">
        <h2 class="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">Legal</h2>
        <ul class="mt-6 space-y-4">{legal}</ul>
      </nav>
      <div class="lg:col-span-3">
        <h2 class="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">Demonstration contact</h2>
        <address class="mt-6 space-y-4 text-sm not-italic leading-7 text-ivory/65">
          <p>Gachibowli, Hyderabad<br />Telangana 500032, India</p>
          <p>{email}<br />{phone}</p>
        </address>
        <p class="mt-4 text-[10px] uppercase tracking-[0.18em] text-stone">Fictional details — not monitored</p>
      </div>
    </div>
    <div class="mt-16 flex flex-col gap-5 border-t border-white/10 pt-8 text-xs leading-6 text-ivory/45 sm:flex-row sm:items-start sm:justify-between">
      <p class="max-w-2xl">{demo_notice}</p>
      <p class="shrink-0">© {year} Elevora. Rust rebuild.</p>
    </div>
  </div>
</footer>"##,
        logo = logo(false),
        tagline = escape(site.s("tagline")),
        location = escape(site.s("location")),
        explore = explore,
        tools = tools,
        legal = legal,
        email = escape(site.s("email")),
        phone = escape(site.s("phone")),
        demo_notice = escape(site.s("demoNotice")),
        year = year,
    )
}

/// Breadcrumb trail.
#[must_use]
pub fn breadcrumbs(items: &[(&str, &str)]) -> String {
    let mut buffer = Html::new();
    buffer.raw(
        r##"<nav aria-label="Breadcrumb" class="font-sans text-[10px] uppercase tracking-[0.22em] text-charcoal/50"><ol class="flex flex-wrap items-center gap-2">"##,
    );
    for (index, (label, href)) in items.iter().enumerate() {
        if index > 0 {
            buffer.raw(r##"<li aria-hidden="true">/</li>"##);
        }
        if href.is_empty() {
            buffer.element("li", &[("aria-current", "page")], label);
        } else {
            buffer.raw(&format!(
                r##"<li><a class="transition-colors hover:text-midnight" href="{}">{}</a></li>"##,
                escape(href),
                escape(label)
            ));
        }
    }
    buffer.raw("</ol></nav>");
    buffer.finish()
}
