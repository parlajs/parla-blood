# @parlajs/blood

## 0.12.0

### 💥 Breaking changes

- Needs Blood 0.0.29 ([#83](https://github.com/parlajs/parla-blood/pull/83) by [@marcalexiei](https://github.com/marcalexiei))

  Install it with `blood toolchain install 0.0.29` and pin it with `blood toolchain use 0.0.29`. From 0.0.28, then run `blood pkg update` and, on your own code, `blood rewrite --to 0.0.29 --from 0.0.28 --apply`.

## 0.11.0

### 💥 Breaking changes

- Needs Blood 0.0.28 ([#80](https://github.com/parlajs/parla-blood/pull/80) by [@marcalexiei](https://github.com/marcalexiei))

  Install it with `blood toolchain install 0.0.28` and pin it with `blood toolchain use 0.0.28`. From 0.0.27, then run `blood pkg update` and, on your own code, `blood rewrite --to 0.0.28 --from 0.0.27 --apply`.

## 0.10.0

### 💥 Breaking changes

- Needs Blood 0.0.27 ([#75](https://github.com/parlajs/parla-blood/pull/75) by [@marcalexiei](https://github.com/marcalexiei))

  Install it with `blood toolchain install 0.0.27` and pin it with `blood toolchain use 0.0.27`. From 0.0.25, then run `blood pkg update` and, on your own code, `blood rewrite --to 0.0.26 --from 0.0.25 --apply` and `blood rewrite --to 0.0.27 --from 0.0.26 --apply`.

## 0.9.0

### 💥 Breaking changes

- Needs Blood 0.0.25 ([#73](https://github.com/parlajs/parla-blood/pull/73) by [@marcalexiei](https://github.com/marcalexiei))

  Install it with `blood toolchain install 0.0.25` and pin it with `blood toolchain use 0.0.25`. From 0.0.23, then run `blood pkg update` and `blood rewrite --to 0.0.24 --from 0.0.23 --apply` on your own code.

## 0.8.0

### 💥 Breaking changes

- Needs Blood 0.0.23 ([#70](https://github.com/parlajs/parla-blood/pull/70) by [@marcalexiei](https://github.com/marcalexiei))

  Install it with `blood toolchain install 0.0.23`, pin it with `blood toolchain use 0.0.23`, then run `blood pkg fetch` once.

- A locale whose name is no language tag does not compile ([#52](https://github.com/parlajs/parla-blood/pull/52) by [@marcalexiei](https://github.com/marcalexiei))

  `EnUS` was read as `en-u-s` in silence. Write `en-US` as `EnUs`.

- `lookup` finds a message by its key ([#67](https://github.com/parlajs/parla-blood/pull/67) by [@marcalexiei](https://github.com/marcalexiei))

  For a key that comes from data, such as a game's items:

  ```blood
  Items.lookup("iron_sword") // .Some(Items.Message.IronSword)
  ```

  It gives `.None` for a key the namespace lacks, and for a message with variables. An app's own `Items.lookup` needs another name.

- `t` writes a message in the page's locale ([#60](https://github.com/parlajs/parla-blood/pull/60) by [@marcalexiei](https://github.com/marcalexiei))

  Set the locale once, and leave it out of each call:

  ```blood
  fn header(count: i64) -> str needs { parla.Page } {
      "${Cart.t(.Title)}: ${Cart.t(.Items { count })}"
  }

  provide { Locale.Page(.It) } { header(3) } // Il tuo carrello: 3 articoli
  ```

  `.text(locale)` stays, for a message in another language than the page's. An app's own `Cart.t` or `Locale.Page` needs another name.

### ✨ Features

- The docs ship in the package, for coding agents ([#62](https://github.com/parlajs/parla-blood/pull/62) by [@marcalexiei](https://github.com/marcalexiei))

  They are in the `docs/` of the folder that `blood pkg info parla` prints as `cached`. [AI agents](https://parlajs.github.io/parla-blood/agents/) has what to add to your `AGENTS.md`.

- A namespace holds about four times as many plain texts ([#66](https://github.com/parlajs/parla-blood/pull/66) by [@marcalexiei](https://github.com/marcalexiei))

  In 10 languages, 1,000 messages of plain text now compile, in any order of the keys. Messages with many plural cases reach the same limit as before.

- A currency named by a variable ([#45](https://github.com/parlajs/parla-blood/pull/45) by [@marcalexiei](https://github.com/marcalexiei))

  A MessageFormat 2 text may take the currency from the app, as a `str`:

  ```blood
  total: str = r"Total: {$price :currency currency=$code}",

  Shop.Message.Total { price: 12.5, code: "EUR" }.text(.En) // Total: €12.50
  ```

- Numbers without separators ([#44](https://github.com/parlajs/parla-blood/pull/44) by [@marcalexiei](https://github.com/marcalexiei))

  A year or an id is an `i64` that prints as `2026`, not `2,026`, in the digits of its locale:

  ```blood
  founded: str = "Founded in {year, number, ::group-off}",
  // MessageFormat 2
  founded: str = r"Founded in {$year :number useGrouping=never}",
  ```

  Decimals, percentages and currencies take it too.

### 🐛 Fixes

- A text may write a currency's code in lower case, as `currency=eur` ([#49](https://github.com/parlajs/parla-blood/pull/49) by [@marcalexiei](https://github.com/marcalexiei))

- An MF2 function after a declaration keeps its options ([#50](https://github.com/parlajs/parla-blood/pull/50) by [@marcalexiei](https://github.com/marcalexiei))

  `useGrouping=auto` undoes a declared `never`, and `:date` and `:time` may follow `.input {$when :datetime}`.

- Errors that gave the wrong reason ([#53](https://github.com/parlajs/parla-blood/pull/53) by [@marcalexiei](https://github.com/marcalexiei))

  Among them `=+1`, `=1` in a `select`, an MF2 text that starts with `.`, and `u:locale`. An MF2 attribute may have a namespace.

- Plurals compile in a language whose rules CLDR leaves out, such as Tatar ([#51](https://github.com/parlajs/parla-blood/pull/51) by [@marcalexiei](https://github.com/marcalexiei))

  They have only `other`, as CLDR says. So do the ordinals of Norwegian Nynorsk and Maltese.

## 0.7.0

### 💥 Breaking changes

- A region borrows its language's texts, and `partial` goes on the locale ([#21](https://github.com/parlajs/parla-blood/pull/21) by [@marcalexiei](https://github.com/marcalexiei))

  A text that `EnGb` lacks is now the one of `En`, where it was the first locale's, and one that `ZhTw` lacks that of `ZhHant`. A region whose language is a locale may lack texts without saying so.

  Any other locale with gaps says so once, on the enum, and no longer in each namespace:

  ```blood
  @derive(Copy, Eq, parla.Locale) pub enum Locale { En, It, @parla.Locale(partial: true) Pl }
  ```

  Remove `@parla.Icu(partial: true)` and `@parla.Mf2(partial: true)` from the fields of your namespaces.

- Only `parla.Icu`, `parla.Mf2` and `parla.Locale` are public ([#20](https://github.com/parlajs/parla-blood/pull/20) by [@marcalexiei](https://github.com/marcalexiei))

  What the macros and the code they write use is private: `parla.Runtime`, `parla.Catalog`, `parla.parent_locale`, `parla.category_index`, `parla.plural_category` and the `derive_*` functions.

### ✨ Features

- `Locale.matching` and `text_direction`, and `from_tag` in any case ([#22](https://github.com/parlajs/parla-blood/pull/22) by [@marcalexiei](https://github.com/marcalexiei))

  ```blood
  let locale = Locale.from_tag(cookie) ?? Locale.matching(accept_language) ?? .En
  "<html lang=\"${locale.tag()}\" dir=\"${locale.text_direction()}\">"
  ```

  `matching` finds the closest locale to a tag or to an `Accept-Language` header, by CLDR's likely scripts and parent locales, as Parla's `matchLocale` does: `es-MX` finds `es-419` before `es`.

### 🐛 Fixes

- Compile errors quote the locales and variables they name ([#23](https://github.com/parlajs/parla-blood/pull/23) by [@marcalexiei](https://github.com/marcalexiei))

  "hello: has no text in it" is now "hello: has no text in `it`, which is not `partial`".

- MF2 `:number` on a percentage or a currency does not compile ([#24](https://github.com/parlajs/parla-blood/pull/24) by [@marcalexiei](https://github.com/marcalexiei))

  `.input {$x :percent} {{{$x :number}}}` printed a percentage, where the standard's own implementation prints a plain number.

- A name that Blood cannot hold gets an error that says where it is ([#25](https://github.com/parlajs/parla-blood/pull/25) by [@marcalexiei](https://github.com/marcalexiei))

  `{0}`, `{año}` or `{$user-name}` in a text, two keys that make one message, as `step_1` and `step1`, and a namespace with no texts.

## 0.6.0

### 💥 Breaking changes

- Needs Blood 0.0.22 ([#14](https://github.com/parlajs/parla-blood/pull/14) by [@marcalexiei](https://github.com/marcalexiei))

  Install it with `blood toolchain install 0.0.22`, then pin it with `blood toolchain use 0.0.22`.

### ✨ Features

- Dates and times ([#17](https://github.com/parlajs/parla-blood/pull/17) by [@marcalexiei](https://github.com/marcalexiei))

  A text writes a date or a time as its locale does, from Blood's own `std.time` types:

  ```blood
  namespace app.locales.it
  pub struct Order { due: str = "Scade {day, date, long}" }

  Order.Message.Due { day: std.time.date(2026, 12, 24)? }.text(.It) // Scade 24 dicembre 2026
  ```

  - A field is a `std.time.Date`, a `std.time.TimeOfDay`, or a `std.time.DateTime` where a message shows both. The app picks the time zone, as with `std.time.local`.
  - Dates come in `short`, `medium`, `long` and `full`, times in `short` and `medium`. MessageFormat 2 takes `:date`, `:time` and `:datetime`.
  - Dates do not compile yet in a locale whose calendar is not the Gregorian one, as Thai or Persian.

### 🐛 Fixes

- A region's locale is written in its own script ([#16](https://github.com/parlajs/parla-blood/pull/16) by [@marcalexiei](https://github.com/marcalexiei))

  `pa-PK` and `uz-AF` wrote Latin digits, those of `pa` and `uz`, where they write `۱۲۳`. The other regions that change their language's script, such as `zh-TW` and `sr-ME`, now read their own data too.

## 0.5.0

### ✨ Features

- Every locale's own digits ([#12](https://github.com/parlajs/parla-blood/pull/12) by [@marcalexiei](https://github.com/marcalexiei))

  A number in Persian, Bengali, Marathi, Burmese or the Arabic of Egypt, among others, takes that locale's digits. Before, such a message did not compile:

  ```blood
  namespace app.locales.fa
  pub struct Cart { items: str = "{count, number} کالا" }

  Cart.Message.Items { count: 12345 }.text(.Fa) // ۱۲٬۳۴۵ کالا
  ```

  A `str` still prints as you pass it.

## 0.4.0

### ✨ Features

- Currencies ([#9](https://github.com/parlajs/parla-blood/pull/9) by [@marcalexiei](https://github.com/marcalexiei))

  A text that names one writes a price as its locale does, from an `f64`:

  ```blood
  namespace app.locales.it
  pub struct Cart { total: str = "Totale: {price, number, ::currency/EUR}" }

  Cart.Message.Total { price: 1234.5 }.text(.It) // Totale: 1234,50 €
  ```

  - ICU takes `::currency/EUR`, and digits with it, as `::currency/EUR .` for none. MessageFormat 2 takes `:currency`, with `currency` and `fractionDigits`.
  - Any currency in use today works. A code that is not in use does not compile.

### 🐛 Fixes

- Percentages in Anii (`blo`) compile ([#9](https://github.com/parlajs/parla-blood/pull/9) by [@marcalexiei](https://github.com/marcalexiei))

  Their minus follows the percent sign, which was refused before.

## 0.3.0

### ✨ Features

- Decimals and percentages ([#5](https://github.com/parlajs/parla-blood/pull/5) by [@marcalexiei](https://github.com/marcalexiei))

  A text that asks for them makes its field an `f64`:

  ```blood
  namespace app.locales.it
  pub struct Cart { total: str = "{weight, number, ::.00} kg, {done, number, percent}" }

  Cart.Message.Total { weight: 1234.5, done: 0.25 }.text(.It) // 1234,50 kg, 25%
  ```

  - ICU takes `percent`, `::percent`, `::.00`, `::.0#` and `::.`; MessageFormat 2 takes `:percent`, and `minimumFractionDigits` and `maximumFractionDigits`.
  - `{n, number}` is still an `i64`, unless another text of the same message asks for decimals of `n`.
  - Plurals of a decimal and currencies are still refused with a compile error.

## 0.2.0

### 💥 Breaking changes

- A namespace is a catalog per language, as Parla's ([`2a91cab`](https://github.com/parlajs/parla-blood/commit/2a91cabe56311128ed1335a52280988ec976804d) by [@marcalexiei](https://github.com/marcalexiei))

  Each catalog has the same keys, and the macro writes the typed messages from them:

  ```blood
  namespace app.locales.it
  pub struct Cart { items: str = "{count, plural, one {# articolo} other {# articoli}}" }

  namespace app
  @derive(parla.Icu) pub struct Cart { locale: Locale, en: locales.en.Cart, it: locales.it.Cart }

  Cart.Message.Items { count: 12345 }.text(.It) // 12.345 articoli
  ```

  - Move each text from its variant's attribute to a catalog: a struct per language, whose defaults are the texts. The key `out_of_stock` makes the variant `OutOfStock`.
  - Replace each enum of messages with a struct that derives `parla.Icu` or `parla.Mf2`, and drop your `Texts` struct and `Messages` trait.
  - `Cart.Items` is now `Cart.Message.Items`. A field is an `i64` where a text counts or formats it, and a `str` elsewhere.
  - A default of `""` in `Texts` is now `@parla.Icu(partial: true)` on the catalog's field.

## 0.1.0

### ✨ Features

- Typed, localized messages, whose ICU or MessageFormat 2 text a macro reads while your app compiles ([`71cb394`](https://github.com/parlajs/parla-blood/commit/71cb39419ac92ddbc1e025bd6affa7192cd69bfc) by [@marcalexiei](https://github.com/marcalexiei))

  - Text, variables, selects, cardinal, ordinal and exact plurals, and integers grouped as each locale writes them.
  - A missing translation, a misspelled variable or anything it cannot read yet, such as dates, currencies, decimals and markup, does not compile. The error names the message and the locale.
  - It runs natively and in WebAssembly.
  - Needs Blood 0.0.19. Blood is pre-alpha, so an update of it may break this package.
