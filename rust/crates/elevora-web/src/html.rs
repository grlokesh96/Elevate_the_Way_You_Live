//! Minimal, allocation-friendly HTML helpers.
//!
//! Every interpolation goes through [`escape`]; attribute helpers escape quotes
//! so user content (names, enquiry summaries, admin edits) can never break out
//! of markup.

use std::fmt::Write as _;

/// Escapes text for HTML element content and quoted attributes.
#[must_use]
pub fn escape(value: &str) -> String {
    let mut out = String::with_capacity(value.len() + 8);
    for character in value.chars() {
        match character {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            character => out.push(character),
        }
    }
    out
}

/// Escapes text for JavaScript/JSON embedded in `<script>` tags.
#[must_use]
pub fn escape_json_for_script(value: &str) -> String {
    value
        .replace('<', "\\u003c")
        .replace('>', "\\u003e")
        .replace('&', "\\u0026")
        .replace('\u{2028}', "\\u2028")
        .replace('\u{2029}', "\\u2029")
}

/// Small builder that keeps page assembly readable.
#[derive(Default)]
pub struct Html {
    buffer: String,
}

impl Html {
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    pub fn raw(&mut self, value: &str) -> &mut Self {
        self.buffer.push_str(value);
        self
    }

    pub fn text(&mut self, value: &str) -> &mut Self {
        self.buffer.push_str(&escape(value));
        self
    }

    pub fn open(&mut self, tag: &str, attributes: &[(&str, &str)]) -> &mut Self {
        let _ = write!(self.buffer, "<{tag}");
        for (name, value) in attributes {
            let _ = write!(self.buffer, " {name}=\"{}\"", escape(value));
        }
        self.buffer.push('>');
        self
    }

    pub fn close(&mut self, tag: &str) -> &mut Self {
        let _ = write!(self.buffer, "</{tag}>");
        self
    }

    pub fn element(&mut self, tag: &str, attributes: &[(&str, &str)], content: &str) -> &mut Self {
        self.open(tag, attributes).text(content).close(tag)
    }

    pub fn void(&mut self, tag: &str, attributes: &[(&str, &str)]) -> &mut Self {
        let _ = write!(self.buffer, "<{tag}");
        for (name, value) in attributes {
            let _ = write!(self.buffer, " {name}=\"{}\"", escape(value));
        }
        self.buffer.push_str(" />");
        self
    }

    /// Writes `<tag class=...>content</tag>` with pre-escaped content.
    pub fn block(&mut self, tag: &str, class: &str, content: &str) -> &mut Self {
        self.raw(&format!(
            "<{tag} class=\"{}\">{content}</{tag}>",
            escape(class)
        ))
    }

    #[must_use]
    pub fn finish(self) -> String {
        self.buffer
    }
}

/// Formats a list of class names, skipping empties.
#[must_use]
pub fn classes(names: &[&str]) -> String {
    names
        .iter()
        .filter(|name| !name.is_empty())
        .copied()
        .collect::<Vec<_>>()
        .join(" ")
}

#[cfg(test)]
mod tests {
    use super::{Html, escape, escape_json_for_script};

    #[test]
    fn escapes_dangerous_characters() {
        assert_eq!(
            escape("<script>alert('x' & \"y\")</script>"),
            "&lt;script&gt;alert(&#39;x&#39; &amp; &quot;y&quot;)&lt;/script&gt;"
        );
    }

    #[test]
    fn builders_escape_text_and_attributes() {
        let mut html = Html::new();
        html.open("a", &[("href", "/x?a=1&b=2"), ("title", "\"quoted\"")])
            .text("<click>")
            .close("a");
        assert_eq!(
            html.finish(),
            "<a href=\"/x?a=1&amp;b=2\" title=\"&quot;quoted&quot;\">&lt;click&gt;</a>"
        );
    }

    #[test]
    fn script_payloads_cannot_close_the_tag() {
        assert_eq!(
            escape_json_for_script("</script><script>"),
            "\\u003c/script\\u003e\\u003cscript\\u003e"
        );
    }
}
