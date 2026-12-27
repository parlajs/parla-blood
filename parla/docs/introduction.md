# What is it?

Typed i18n for Blood, whose messages a macro reads while your app compiles.

`parla` localizes [Blood](https://blood-lang.org) apps. You write a catalog of texts per language. A macro reads them while your app compiles, and writes a typed message for each key.

```blood
namespace app.locales.en
pub struct Cart { greeting: str = "Hi {name}!" }

namespace app.locales.it
pub struct Cart { greeting: str = "Ciao {name}!" }

namespace app
@derive(parla.Icu) pub struct Cart { locale: Locale, en: locales.en.Cart, it: locales.it.Cart }

provide { Locale.Page(.It) } {
    Cart.t(.Greeting { name: "Ada" }) // Ciao Ada!
}
```

## What you get

- **No build step.** There is no generator to run, no generated file to commit and nothing to load.
- **Mistakes that do not compile.** A missing translation, a misspelled variable and a broken plural are [compile errors](reference/compile-errors.md).
- **Messages you can pass around.** A message is [a value](guide/messages.md), and so is [an error](guide/errors.md).
- **Standard syntax.** Texts are ICU MessageFormat or [MessageFormat 2](guide/mf2.md), with Unicode's plural rules.

## What it costs

- **The catalogs are Blood files**, not the JSON a translation service reads.
- **It covers less than Parla**: no units or markup yet. See [what it reads](reference/syntax.md).
- **Blood is pre-alpha.** Each version of `parla` fits one version of Blood.

It comes from [Parla](https://parlajs.github.io/parla/), which does this for TypeScript: [how they differ](reference/next-to-parla.md).
