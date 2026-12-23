# vena

Compiles ICU and MessageFormat 2 catalogs to typed [Blood](https://blood-lang.org) functions: [Parla](https://github.com/parlajs/parla)'s messages for native code and WebAssembly.

> [!WARNING]
> An experiment, not published yet. Blood is pre-alpha, so an update of it may break the generated code.

```json
{ "items": "{count, plural, =0 {Your cart is empty} one {# item} other {# items}}" }
```

```blood
messages.cart.items(.En, count: 12345) // 12,345 items
messages.cart.items(.Pl, count: 12345) // 12 345 produktów
```

A missing, misspelled or mistyped argument does not compile.

## Use

`generate` reads the catalogs with Parla's format packages and writes one Blood file ([example](example/generate.ts)):

```ts
import { icu } from '@parlajs/format-icu';
import { generate } from '@parlajs/vena';

generate({
  root: import.meta.dirname,
  locales: ['en', 'it', 'pl'],
  sourceLocale: 'en',
  outFile: 'messages.blood',
  bloodNamespace: 'example.messages',
  namespaces: {
    cart: { format: icu, path: 'locales/{locale}/cart.json' },
  },
});
```

The generated code calls the Blood package in `runtime/`.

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

Anything refused fails `generate`, naming the file and the key.

## Develop

Needs Node 26, pnpm, Blood 0.0.19 with `~/.blood/bin` in `PATH`, and for WebAssembly `wasm-ld`, which `brew install lld` or a Rust toolchain has:

```sh
export BLOOD_WASM_LD="$(rustc --print target-libdir)/../bin/gcc-ld/wasm-ld"
```

```sh
pnpm example    # generates and runs example/, `-- it` for Italian
pnpm validate   # every check
```
