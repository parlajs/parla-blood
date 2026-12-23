<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/logo-dark.svg">
    <img src="./.github/assets/logo.svg" alt="Parla for Blood" width="364">
  </picture>
</h1>

Compiles ICU and MessageFormat 2 catalogs to typed [Blood](https://blood-lang.org) functions: [Parla](https://github.com/parlajs/parla)'s messages for native code and WebAssembly.

> [!WARNING]
> An experiment. Blood is pre-alpha, so an update of it may break the generated code.

```json
{ "items": "{count, plural, =0 {Your cart is empty} one {# item} other {# items}}" }
```

```blood
messages.cart.items(.En, count: 12345) // 12,345 items
messages.cart.items(.Pl, count: 12345) // 12 345 produktów
```

A missing, misspelled or mistyped argument does not compile.

## Install

The compiler, built from a clone, with Blood 0.0.19:

```sh
git clone --branch v0.1.0 https://github.com/parlajs/parla-blood
cd parla-blood
blood build parla.compiler.main -o build/parla
```

The runtime the generated code calls, in your package:

```sh
blood pkg add github:parlajs/parla-blood@v0.1.0 --path runtime --name parla
blood pkg lock
```

## Use

`parla` reads a `parla.json`, whose paths start from its folder, and writes one Blood file ([example](example)):

```json
{
  "locales": ["en", "it", "pl"],
  "source_locale": "en",
  "out_file": "messages.blood",
  "blood_namespace": "example.messages",
  "namespaces": [{ "name": "cart", "format": "icu", "path": "locales/{locale}/cart.json" }]
}
```

```sh
./build/parla example/parla.json
```

`format` is `icu` or `mf2`.

- **A key is a function**, a group a namespace, and `sentBy` is `sent_by`. A name that is a Blood keyword gets a `_`.
- **A message a locale lacks** is the source locale's, with that language's plurals and the page's numbers.
- **Plural rules and separators** come from CLDR, only for the locales and rules the messages use.

## What it compiles

| Compiled                                     | Refused, for now                  |
| -------------------------------------------- | --------------------------------- |
| Text and variables                           | Dates, times, currencies, units   |
| `:string` selects                            | Markup                            |
| Cardinal, ordinal and exact plurals          | `offset`                          |
| Integers (`i64`), grouped as the locale does | Decimals, and every number option |
| Locales written with Latin digits            | Other digits, as Persian's        |

The same code runs natively and as `wasm32-unknown-unknown`, where it imports nothing of the host.

Anything refused fails the build of the catalogs, naming the file and the key.

## Develop

Needs Blood 0.0.19 with `~/.blood/bin` in `PATH`, and for WebAssembly `wasmtime` and LLVM's `wasm-ld` (`brew install lld`; `BLOOD_WASM_LD` names another). Where `clang --print-targets` lists no `wasm32`, as with most of Apple's, `brew install llvm` and set `BLOOD_CC` to its `clang`.

```sh
blood run example.main -- it   # prints the example in Italian
./validate.sh                  # every check
```

Plural rules and number formats are Unicode's, under [its license](UNICODE-LICENSE.txt).
