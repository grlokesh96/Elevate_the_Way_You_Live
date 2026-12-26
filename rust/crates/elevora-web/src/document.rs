//! HTML document shell: metadata, fonts, styles, scripts and page data.

use elevora_core::json::Value;

use crate::context::{Ctx, Page, site_name};
use crate::html::{escape, escape_json_for_script};
use crate::{ui, year_now};

/// Wraps a page body in the shared document, mirroring the Next.js root layout.
#[must_use]
pub fn document(ctx: &Ctx<'_>, page: &Page, page_data: Option<&Value>, scripts: &[&str]) -> String {
    let full_title = if page.title.contains("Elevora") {
        page.title.clone()
    } else {
        format!("{} · {}", page.title, site_name())
    };
    let canonical = if page.canonical.is_empty() {
        String::new()
    } else {
        format!(
            r##"<link rel="canonical" href="{}" />"##,
            escape(&page.canonical)
        )
    };
    let page_data = page_data.map_or_else(String::new, |value| {
        format!(
            r##"<script type="application/json" id="elevora-page-data">{}</script>"##,
            escape_json_for_script(&value.to_json())
        )
    });
    let script_tags: String = scripts
        .iter()
        .map(|src| format!(r##"<script type="module" src="{}"></script>"##, escape(src)))
        .collect();

    format!(
        r##"<!DOCTYPE html>
<html lang="en-IN" data-scroll-behavior="smooth">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{title}</title>
<meta name="description" content="{description}" />
<meta name="application-name" content="Elevora" />
<meta name="theme-color" content="#0B0B0B" />
<meta name="robots" content="{robots}" />
<meta property="og:title" content="{title}" />
<meta property="og:description" content="{description}" />
<meta property="og:site_name" content="Elevora" />
<meta property="og:locale" content="en_IN" />
<meta property="og:type" content="website" />
<meta property="og:image" content="/images/hero-elevora.jpg" />
<meta name="twitter:card" content="summary_large_image" />
{canonical}
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="icon" href="/icon.svg" type="image/svg+xml" />
<link rel="preload" href="/static/fonts/cormorant-garamond-500.woff2" as="font" type="font/woff2" crossorigin />
<link rel="preload" href="/static/fonts/inter-400.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/static/css/elevora.css" />
<script>document.documentElement.dataset.enhanced="pending";</script>
</head>
<body class="min-h-screen bg-ivory font-sans text-midnight antialiased">
<a href="#main-content" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-champagne focus:px-5 focus:py-3 focus:font-sans focus:text-xs focus:font-semibold focus:uppercase focus:tracking-[0.18em] focus:text-midnight">Skip to main content</a>
{header}
{body}
{footer}
<div id="elevora-offline" role="status" class="fixed bottom-5 left-1/2 hidden -translate-x-1/2 border border-champagne/40 bg-midnight px-5 py-3 font-sans text-[10px] uppercase tracking-[0.2em] text-champagne">You are offline · local demo data remains available</div>
<div data-compare-tray></div>
{page_data}
<script type="module" src="/static/js/elevora.js"></script>
{scripts}
</body>
</html>"##,
        title = escape(&full_title),
        description = escape(&page.description),
        robots = escape(&page.robots),
        canonical = canonical,
        header = ui::header(ctx),
        body = page.body,
        footer = ui::footer(year_now()),
        page_data = page_data,
        scripts = script_tags,
    )
}
