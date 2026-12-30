[CIBadge]: https://img.shields.io/github/actions/workflow/status/parlajs/parla-blood/ci.yml?branch=main&event=push&label=CI&labelColor=0a0a0a
[CIURL]: https://github.com/parlajs/parla-blood/actions/workflows/ci.yml
[releaseBadge]: https://img.shields.io/github/v/release/parlajs/parla-blood?labelColor=0a0a0a
[releaseURL]: https://github.com/parlajs/parla-blood/releases
[licenseBadge]: https://img.shields.io/github/license/parlajs/parla-blood?labelColor=0a0a0a
[licenseURL]: ./LICENSE

<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/logo-dark.svg">
    <img src="./.github/assets/logo.svg" alt="Parla for Blood" width="364">
  </picture>
</h1>

<div align="center">

[![CI][CIBadge]][CIURL]
[![release][releaseBadge]][releaseURL]
[![license][licenseBadge]][licenseURL]

</div>

Typed i18n for [Blood](https://blood-lang.org), after [Parla](https://github.com/parlajs/parla): a macro reads ICU and MessageFormat 2 messages at compile time.

> [!WARNING]
> An experiment. Blood is pre-alpha, so an update of it may break this package.

```blood
namespace app.locales.en
pub struct Cart { items: str = "{count, plural, one {# item} other {# items}}" }

namespace app.locales.it
pub struct Cart { items: str = "{count, plural, one {# articolo} other {# articoli}}" }

namespace app
@derive(parla.Icu) pub struct Cart { locale: Locale, en: locales.en.Cart, it: locales.it.Cart }

provide { Locale.Page(.It) } { Cart.t(.Items { count: 12345 }) } // 12.345 articoli
```

- **A catalog per language**, as in Parla: a namespace is the same keys in each.
- **No build step**: no generator, no generated files, nothing to load.
- **A mistake does not compile**: a missing translation, a misspelled variable, a broken plural.
- **A message is a value**: return it, store it, or make it an error that speaks every language.

[Docs](https://parlajs.github.io/parla-blood/) · [Showcase](https://parlajs.github.io/parla-blood/showcase/)

## Install

With Blood 0.0.27:

```sh
blood pkg add github:parlajs/parla-blood@v0.10.0 --path parla
blood pkg lock
```

## Set up

Name your locales once:

```blood
namespace app

@derive(Copy, Eq, parla.Locale) pub enum Locale { En, It, @parla.Locale(partial: true) PtBr }
```

Then a namespace per feature, whose catalogs hold the same keys, each a text:

```blood
@derive(parla.Icu) pub struct Cart {
    locale: Locale,
    en: locales.en.Cart,
    it: locales.it.Cart,
    pt_br: locales.pt_br.Cart,
}
```

- The macro writes `Cart.Message`: a variant per key, `out_of_stock` as `OutOfStock`, with the fields its text reads.
- `parla.Mf2` instead of `parla.Icu` reads MessageFormat 2, best in raw strings: `r"Hi {$name}"`.
- A missing text does not compile, but in a `partial` locale, or in a region such as `EnGb` where `En` is a locale: it is borrowed from the language, then from the first locale, with that text's plurals and the page's numbers.
- `Cart.t(.Title)` writes a message in the page's locale, which `provide { Locale.Page(.It) } { … }` sets once. A function that calls it declares `needs { parla.Page }`.
- `Cart.Message.Title.text(.It)` writes it in a locale you name.
- `Items.lookup("iron_sword")` finds the message of a key from data, if it has no variables.
- `Locale.from_tag("pt-BR")`, `Locale.matching(accept_language)`, `.tag()` and `.text_direction()` come from `parla.Locale`.

A coding agent finds these docs [in the package](https://parlajs.github.io/parla-blood/agents/).

## What it reads

| Read                                         | Refused, for now                  |
| -------------------------------------------- | --------------------------------- |
| Text and variables                           | Units                             |
| `select`                                     | Markup                            |
| Cardinal, ordinal and exact plurals          | `offset`                          |
| Integers (`i64`), grouped as the locale does | Plurals of decimals               |
| Decimals, percentages, currencies (`f64`)    | Other number options              |
| Each locale's own digits, as Persian's ۱۲۳   | Calendars but the Gregorian       |
| Dates and times, in four lengths             | Zone names, date skeletons        |

- A field is an `i64` where a text counts or formats it, as `{n, number}` does, and a `str` elsewhere.
- It is an `f64` where a text asks for decimals: `{weight, number, ::.00}`, `{done, number, percent}`, `{price, number, ::currency/EUR}`, or MF2's `{$price :currency currency=EUR}`.
- A price whose currency the app knows is `{$price :currency currency=$code}`, in MF2 only: `code` is a `str`, as `"EUR"`.
- A date is a `std.time.Date`, a time a `std.time.TimeOfDay`, and both a `std.time.DateTime`: `{day, date, long}`, `{at, time, short}`, or MF2's `{$when :datetime}`. The app picks the time zone.
- In 10 languages, a namespace holds about 1,000 messages of plain text, or 60 with many plural cases: Blood limits what a macro may do. Use one per feature.
- A year or an id takes no separators: `{year, number, ::group-off}`, or MF2's `{$year :number useGrouping=never}`.
- It runs natively and as `wasm32-unknown-unknown`, where it imports nothing of the host.

## Develop

Needs Blood 0.0.27 with `~/.blood/bin` in `PATH`, and for WebAssembly `wasmtime` and LLVM's `wasm-ld` (`brew install lld`; `BLOOD_WASM_LD` names another). Where `clang --print-targets` lists no `wasm32`, as with most of Apple's, `brew install llvm` and set `BLOOD_CC` to its `clang`.

```sh
blood run example.main -- it   # prints the example in Italian
./validate.sh                  # every check
pnpm install && pnpm site:dev  # the docs, with Node
```

Plural rules, number and date formats are Unicode's, under [its license](UNICODE-LICENSE.txt).
