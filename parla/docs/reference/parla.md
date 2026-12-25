# The parla package

What an app derives, and what that writes.

## `parla.Icu` and `parla.Mf2`

Derive on a namespace, a struct with:

- a field `locale`, whose type is your enum of locales;
- a field per locale, whose type is its catalog: a struct of `str` fields, each with its text as the default.

For a namespace `Cart`, they write:

| Name                                                  | What it is                                                     |
| ----------------------------------------------------- | -------------------------------------------------------------- |
| `Cart.Message`                                        | An enum: a variant per key, whose fields are `i64`, `f64`, `str` or a `std.time` type |
| `Cart.t(message: Cart.Message) -> str needs { parla.Page }` | The message in the [page's locale](../guide/locales.md#the-page) |
| `Cart.lookup(key: str) -> Option<Cart.Message>`       | The message with [a key from data](../guide/messages.md#a-key-from-data) |
| `Cart.Message.text(message: Self, locale: Locale) -> str` | The message in a locale                                    |
| `==`                                                  | Whether two messages are the same, with the same fields        |

## `parla.Locale`

Derives on an enum of locales. `@parla.Locale(partial: true)` on a variant lets its catalogs [lack texts](../guide/locales.md#a-partial-locale).

| Function                                | Gives                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------ |
| `tag(locale: Self) -> str`              | Its BCP 47 tag                                                           |
| `text_direction(locale: Self) -> str`   | `ltr` or `rtl`                                                           |
| `from_tag(tag: str) -> Option<Self>`    | The locale with that tag, in any case                                    |
| `matching(wanted: str) -> Option<Self>` | The [closest](../guide/locales.md#the-visitors-locale) to a tag or an `Accept-Language` header |

It also writes `Locale.Page(locale)`, a layer that sets the locale of `parla.Page`.

## `parla.Page`

A service that holds the page's locale. `parla.Page.tag()` gives its tag.
