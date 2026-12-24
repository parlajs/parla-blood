---
'@parlajs/blood': minor
---

feat: `Locale.matching` and `text_direction`, and `from_tag` in any case

```blood
let locale = Locale.from_tag(cookie) ?? Locale.matching(accept_language) ?? .En
"<html lang=\"${locale.tag()}\" dir=\"${locale.text_direction()}\">"
```

`matching` finds the closest locale to a tag or to an `Accept-Language` header, by CLDR's likely scripts and parent locales, as Parla's `matchLocale` does: `es-MX` finds `es-419` before `es`.
