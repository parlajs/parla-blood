# Messages

A namespace is a catalog per language, and each of its keys a typed message.

A namespace groups the messages of one feature. Each language has a catalog for it, a struct with the same keys:

```blood title="locales/en/cart.blood"
namespace app.locales.en

pub struct Cart {
    title: str = "Your cart",
    greeting: str = "Hi {name}!",
    items: str = "{count, plural, one {# item} other {# items}}",
}
```

```blood title="locales/it/cart.blood"
namespace app.locales.it

pub struct Cart {
    title: str = "Il tuo carrello",
    greeting: str = "Ciao {name}!",
    items: str = "{count, plural, one {# articolo} other {# articoli}}",
}
```

The namespace itself names the catalogs:

```blood title="messages.blood"
namespace app

@derive(parla.Icu) pub struct Cart {
    locale: Locale,
    en: locales.en.Cart,
    it: locales.it.Cart,
}
```

Folders are up to you, as Blood reads the `namespace` lines. These follow [Parla's](https://parlajs.github.io/parla/core/namespaces/).

## What the macro writes

An enum `Cart.Message`, with a variant per key and a field per variable:

```blood
pub enum Cart.Message {
    Title,
    Greeting { name: str },
    Items { count: i64 },
}
```

- A key `out_of_stock` becomes `OutOfStock`.
- A variable is an `i64` where a text counts or formats it, and a `str` elsewhere. For a number that no text counts, write `{count, number}`.
- A variable is an `f64` where a text asks for [decimals, a percentage or a currency](../reference/syntax.md#decimals).
- A date or a time is a [`std.time` type](../reference/syntax.md#dates-and-times).
- An `i64` prints as the locale writes it: `12,345` or `12.345`. For a year or an id, write `{year, number, ::group-off}`, which prints `2026`.

## Writing one

`Cart.t` writes a message in the language of the page, which is [set once](locales.md#the-page), so no call names it:

```blood
fn header(count: i64) -> str needs { parla.Page } {
    "${Cart.t(.Title)}: ${Cart.t(.Items { count })}"
}
```

`needs { parla.Page }` says that the function writes for a page. Blood asks for it, and refuses a call where no locale is set.

`text` writes a message in a locale you name, as for an email to someone else:

```blood
Cart.Message.Title.text(.It) // Il tuo carrello
```

## A message is a value

A message knows what it says, not in which language:

```blood
fn status(count: i64) -> Cart.Message {
    if count == 0 { .Title } else { .Items { count } }
}

Cart.t(status(3)) // 3 articoli
```

So a function that has no locale can still return a message. You can keep messages in a `Vec`, match on them, or compare them with `==`.

## A key from data

Where a file or an API names a message, `lookup` finds it by its key, as the catalog spells it:

```blood
if Items.lookup(row.item) is .Some(item) { Items.t(item) } else { row.item.clone() }
```

It gives `.None` for a key the namespace lacks, and for a message with variables, as a key brings no values. So a text that data names has none.

## Which texts it needs

Every catalog needs every key, or the namespace does not compile. [Locales](locales.md#a-partial-locale) covers the exception.

The first locale's text says which variables there are. A translation may leave one out, as Italian does here, but not add one:

```blood
// en
news: str = "{count, number} new for {name}",
// it
news: str = "{count, number} novità",
```

## How many fit in a namespace

In 10 languages, about 1,000 messages of plain text, or 60 with many plural cases. Blood limits what a macro may do, so use a namespace per feature. [Compile errors](../reference/compile-errors.md#a-namespace-that-is-too-big) lists what it says past the limit.
