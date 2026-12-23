<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/logo-dark.svg">
    <img src="./.github/assets/logo.svg" alt="Parla for Blood" width="364">
  </picture>
</h1>

Typed, localized messages for [Blood](https://blood-lang.org), after [Parla](https://github.com/parlajs/parla): a macro reads their ICU or MessageFormat 2 text while it compiles.

> [!WARNING]
> An experiment. Blood is pre-alpha, so an update of it may break this package.

```blood
@derive(app.Messages)
pub enum Cart {
    @app.Messages(
        en: "{count, plural, =0 {Your cart is empty} one {# item} other {# items}}",
        it: "{count, plural, =0 {Il carrello è vuoto} one {# articolo} other {# articoli}}",
    )
    Items { count: i64 },
}

Cart.Items { count: 12345 }.text(.It) // 12.345 articoli
```

- **No build step**: no generator, no generated files, no catalogs to load.
- **A mistake does not compile**: a missing translation, a misspelled variable, a broken plural.
- **A message is a value**: return it, store it, or make it an error that speaks every language.

[Docs](https://parlajs.github.io/parla-blood/) · [Showcase](https://parlajs.github.io/parla-blood/showcase/)

## Install

With Blood 0.0.19:

```sh
blood pkg add github:parlajs/parla-blood@v0.1.0 --path parla
blood pkg lock
```

## Set up

Once per app, name its locales:

```blood
namespace app

@derive(Copy, Eq, parla.Locale) pub enum Locale { En, It, PtBr }

/// One field per locale. Without a default, a missing text does not compile.
pub struct Texts { pub en: str, pub it: str, pub pt_br: str = "" }

@deriver(parla.icu, attrs: app.Texts, uses: [app.Texts, parla.Runtime])
pub trait Messages { fn text(message: Self, locale: Locale) -> str }
```

- `parla.mf2` instead of `parla.icu` reads MessageFormat 2, best in raw strings: `r"Hi {$name}"`.
- A text that a locale lacks is the first locale's, with that language's plurals and the page's numbers.
- `Locale.from_tag("pt-BR")` and `.tag()` come from `parla.Locale`.

## What it reads

| Read                                         | Refused, for now                  |
| -------------------------------------------- | --------------------------------- |
| Text and variables                           | Dates, times, currencies, units   |
| `select`                                     | Markup                            |
| Cardinal, ordinal and exact plurals          | `offset`                          |
| Integers (`i64`), grouped as the locale does | Decimals, and every number option |
| Locales written with Latin digits            | Other digits, as Persian's        |

- Fields are `i64` or `str`, named as the text names them.
- An enum holds about 600 texts with many plural cases, and more of plain ones: Blood limits what a macro may do. Use one per feature.
- An `i64` is always grouped: pass a year or an id as a `str`.
- It runs natively and as `wasm32-unknown-unknown`, where it imports nothing of the host.

## Develop

Needs Blood 0.0.19 with `~/.blood/bin` in `PATH`, and for WebAssembly `wasmtime` and LLVM's `wasm-ld` (`brew install lld`; `BLOOD_WASM_LD` names another). Where `clang --print-targets` lists no `wasm32`, as with most of Apple's, `brew install llvm` and set `BLOOD_CC` to its `clang`.

```sh
blood run example.main -- it   # prints the example in Italian
./validate.sh                  # every check
cd site && pnpm install && pnpm dev   # the docs, with Node
```

Plural rules and number formats are Unicode's, under [its license](UNICODE-LICENSE.txt).
