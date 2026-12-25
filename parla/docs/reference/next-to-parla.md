# Next to Parla

How the Blood package differs from Parla for TypeScript, and why.

[Parla](https://parlajs.github.io/parla/) compiles catalogs to typed TypeScript functions. Blood runs macros while it compiles, so here the language does that work. A namespace is the same in both, a catalog per locale with the same keys:

|                       | Parla                                  | Parla for Blood                        |
| --------------------- | -------------------------------------- | -------------------------------------- |
| A catalog is          | `locales/it/cart.json`                 | A struct, in `locales/it/cart.blood`   |
| A namespace is        | An entry of `parla.config.ts`          | A struct that derives `parla.Icu`      |
| Its types come from   | The texts                              | The texts                              |
| They compile with     | The `parla` CLI or its Vite plugin     | A macro, inside `blood build`          |
| A message is          | A function of its namespace            | A value with typed fields              |
| The locale is         | The instance's, and it can switch      | The page's, set for a block of code    |
| Loading               | Lazy, per locale and namespace         | None: every text is in the binary      |
| A missing translation | Falls back, or fails a strict build    | Does not compile, or [falls back](../guide/locales.md#a-partial-locale) in a region or a `partial` locale |
| A date is             | A `Date`, in the instance's time zone  | A `std.time` value, in the zone you pick |
| Rich text             | Yes                                    | Not yet                                |

## The trade

Blood cannot read a file while it compiles, so a macro cannot open a JSON catalog. The catalogs are Blood structs instead.

If translators work in a tool that needs JSON, that is a real loss. Parla is the better fit there.
