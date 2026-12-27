# AI agents

The docs ship in the package, so a coding agent reads those of the installed version.

`parla` is newer than most models' training data. Its docs ship as Markdown in the package's `docs/` folder, starting from this page, `agents.md`. Add this to your app's `AGENTS.md`, which `blood new` writes:

```md
## parla

parla is newer than your training data. Before writing a message, run `blood pkg info parla`, read
`docs/agents.md` in the folder it prints as `cached`, and then the pages it links for the task: they
match the installed version.
```

Online, the pages are listed in [llms.txt](https://parlajs.github.io/parla-blood/llms.txt), each at its URL with `.md`.

## Essentials

A catalog per language, a struct whose defaults are the texts:

```blood title="locales/en/cart.blood"
namespace example.locales.en

pub struct Cart {
    title: str = "Your cart",
    greeting: str = "Hi {name}!",
    items: str = "{count, plural, =0 {Your cart is empty} one {# item} other {# items}}",
    place: str = "{rank, selectordinal, one {#st} two {#nd} few {#rd} other {#th}} in line",
}
```

The locales, and a namespace per feature that names its catalogs:

```blood title="messages.blood"
namespace example

@derive(Copy, Eq, parla.Locale) pub enum Locale { En, It, @parla.Locale(partial: true) Pl }

/// A namespace: a catalog per locale. A missing text does not compile, but in a partial locale.
@derive(parla.Icu) pub struct Cart {
    locale: Locale,
    en: locales.en.Cart,
    it: locales.it.Cart,
    pl: locales.pl.Cart,
}

/// An error that says what went wrong in every language.
@derive(parla.Icu) pub struct OrderError {
    locale: Locale,
    en: locales.en.OrderError,
    it: locales.it.OrderError,
    pl: locales.pl.OrderError,
}
```

The messages, in the page's language:

```blood title="main.blood"
namespace example

priv fn order(product: str, wanted: i64, left: i64) fails { OrderError.Message } {
    if wanted > left { fail OrderError.Message.OutOfStock { product: product.clone(), left } }
}

/// Every message, in the language of the page.
priv fn show() needs { parla.Page, std.sys.Stdio } fails { std.sys.IoError } {
    let messages: Vec<Cart.Message> = [
        .Title,
        .Greeting { name: "Ada" },
        .Items { count: 0 },
        .Items { count: 1 },
        .Items { count: 12345 },
        .Place { rank: 8 },
    ]
    for message in messages { std.sys.Stdio.write_out("${Cart.t(message)}\n")? }
    try { order("Chianti", 3, 1)? } catch {
        error => std.sys.Stdio.write_out("${OrderError.t(error)}\n")?,
    }
}

/// Prints every message in the locale given first, or in English.
pub fn main() needs { std.sys.Env, std.sys.Stdio } fails { std.sys.IoError } {
    let args = std.os.args()
    let tag = if args.len() > 0 { args[0].clone() } else { "en" }
    provide { Locale.Page(Locale.from_tag(tag) ?? .En) } { show()? }
}
```

## Rules

- A key `out_of_stock` is the message `OrderError.Message.OutOfStock`. A key is not a string: there is no `t("cart.title")`. Only for a key that comes from data, `Items.lookup(key)` gives an `Option` of a message.
- The texts give a message its fields: an `i64` where one counts or formats it, an `f64` for decimals and prices, a [`std.time` type](reference/syntax.md#dates-and-times) for dates, and a `str` elsewhere.
- `Cart.t(…)` writes in the page's locale, and a function that calls it, or calls one that does, declares `needs { parla.Page }`. Set the locale once, with `provide { Locale.Page(locale) } { … }`, where the page or the request starts.
- `Cart.Message.Title.text(.It)` is for a locale other than the page's.
- To switch language, set the page's locale again and write the texts again: keep a message, not its text.
- A new key goes in every catalog, or nothing compiles. Only a `partial` locale or a region [may lack one](guide/locales.md#a-partial-locale).
- MF2 texts are raw strings, `r"…"`, as `$` starts an interpolation in the others.
- Run `blood check` after editing a catalog: a wrong text is [a compile error](reference/compile-errors.md) that names the key and the locale.

## Pages

- [What is it?](introduction.md): Typed i18n for Blood, whose messages a macro reads while your app compiles.
- [Getting started](getting-started.md): Install parla, write a catalog per language and print a first message.
- [Messages](guide/messages.md): A namespace is a catalog per language, and each of its keys a typed message.
- [Plurals and selects](guide/plurals-and-selects.md): Cardinal, ordinal and exact plurals, and selects on a string.
- [Locales](guide/locales.md): Name locales, let a text fall back, and read a tag.
- [Errors that translate](guide/errors.md): Fail with a message that has a text in every language.
- [MessageFormat 2](guide/mf2.md): Derive parla.Mf2 to write texts in MessageFormat 2.
- [WebAssembly](guide/webassembly.md): Compile your messages for a browser, as this site does.
- [Games](guide/games.md): Game logic returns messages, and only what draws knows the language.
- [The parla package](reference/parla.md): What an app derives, and what that writes.
- [What it reads](reference/syntax.md): The ICU and MessageFormat 2 that compile, and what is refused.
- [Compile errors](reference/compile-errors.md): What Blood says when a message is wrong.
- [Next to Parla](reference/next-to-parla.md): How the Blood package differs from Parla for TypeScript, and why.
