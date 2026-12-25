---
'@parlajs/blood': minor
---

feat!: `t` writes a message in the page's locale

Set the locale once, and leave it out of each call:

```blood
fn header(count: i64) -> str needs { parla.Page } {
    "${Cart.t(.Title)}: ${Cart.t(.Items { count })}"
}

provide { Locale.Page(.It) } { header(3) } // Il tuo carrello: 3 articoli
```

`.text(locale)` stays, for a message in another language than the page's. An app's own `Cart.t` or `Locale.Page` needs another name.
