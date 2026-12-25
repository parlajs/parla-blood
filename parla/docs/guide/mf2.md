# MessageFormat 2

Derive parla.Mf2 to write texts in MessageFormat 2.

Derive `parla.Mf2` where you would derive `parla.Icu`:

```blood
@derive(parla.Mf2) pub struct Cart { locale: Locale, en: locales.en.Cart, it: locales.it.Cart }
```

Write the texts as raw strings, `r"…"`, since `$` starts an interpolation in Blood's other strings:

```blood
pub struct Cart {
    items: str = r"
        .input {$count :integer}
        .match $count
        0   {{Your cart is empty}}
        one {{{$count} item}}
        *   {{{$count} items}}",
}
```

`:string`, `:number` and `:integer` work, with `select=ordinal` and `select=exact`. For the rest, see [what it reads](../reference/syntax.md).

Each namespace has one syntax, and an app may use both.
