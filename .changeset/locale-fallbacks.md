---
'@parlajs/blood': minor
---

feat!: a region borrows its language's texts, and `partial` goes on the locale

A text that `EnGb` lacks is now the one of `En`, where it was the first locale's, and one that `ZhTw` lacks that of `ZhHant`. A region whose language is a locale may lack texts without saying so.

Any other locale with gaps says so once, on the enum, and no longer in each namespace:

```blood
@derive(Copy, Eq, parla.Locale) pub enum Locale { En, It, @parla.Locale(partial: true) Pl }
```

Remove `@parla.Icu(partial: true)` and `@parla.Mf2(partial: true)` from the fields of your namespaces.
