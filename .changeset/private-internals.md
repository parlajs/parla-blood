---
'@parlajs/blood': minor
---

feat!: only `parla.Icu`, `parla.Mf2` and `parla.Locale` are public

What the macros and the code they write use is private: `parla.Runtime`, `parla.Catalog`, `parla.parent_locale`, `parla.category_index`, `parla.plural_category` and the `derive_*` functions.
