# Locales

Name locales, let a text fall back, and read a tag.

`Locale` names your locales, and each namespace has a field for each, in its own style:

```blood
@derive(Copy, Eq, parla.Locale) pub enum Locale { En, PtBr, ZhHant }

@derive(parla.Icu) pub struct Cart {
    locale: Locale,
    en: locales.en.Cart,
    pt_br: locales.pt_br.Cart,
    zh_hant: locales.zh_hant.Cart,
}
```

| Tag       | `Locale` | Field     |
| --------- | -------- | --------- |
| `en`      | `En`     | `en`      |
| `pt-BR`   | `PtBr`   | `pt_br`   |
| `zh-Hant` | `ZhHant` | `zh_hant` |
| `es-419`  | `Es419`  | `es_419`  |

Each part of the tag starts with a capital: `EnUS` does not compile, nor does a locale in only one of the two.

## A partial locale

The catalogs of a `partial` locale may lack keys, and so may those of a region or a script whose language is a locale too:

```blood
@derive(Copy, Eq, parla.Locale) pub enum Locale { It, En, EnGb, @parla.Locale(partial: true) Pl }
```

A missing text is borrowed from the closest locale that has it:

| Locale     | Borrows from         | Why                                          |
| ---------- | -------------------- | -------------------------------------------- |
| `Pl`       | `It`                 | The **first** locale, which needs every text |
| `EnGb`     | `En`, `It`           | Its language, then the first locale          |
| `ZhTw`     | `ZhHant`, `Zh`, `It` | The script it writes, then its language      |

It keeps the plurals of its own language, and writes numbers as the page's does. A catalog with no text of its own is an empty struct.

## From a tag

`parla.Locale` converts between a variant and its BCP 47 tag:

```blood
Locale.PtBr.tag()         // pt-BR
Locale.from_tag("pt-br")  // .Some(.PtBr)
Locale.from_tag("pt")     // .None
```

`from_tag` wants the whole tag, in any case, as in `/pt-br/cart`.

## The visitor's locale

`matching` finds the closest locale to a tag or to an `Accept-Language` header, as [Parla's `matchLocale`](https://parlajs.github.io/parla/) does. It gives `.None` where you have no language that is asked for:

```blood
Locale.matching("pt-PT")                 // .Some(.PtBr)
Locale.matching("zh-TW")                 // .Some(.ZhHant)
Locale.matching("de, it;q=0.8")          // .None

let locale = Locale.from_tag(cookie) ?? Locale.matching(header) ?? .En
```

## The page

`Locale.Page` sets the locale that `Cart.t` writes in, for all that runs inside the block:

```blood
fn draw(state: State) -> str {
    provide { Locale.Page(state.locale) } { header(state.count) }
}
```

- **The enum is `pub`**, or only its own file can set the page.
- **To switch language**, change the state and draw again: each `t` then writes in the new one. A text you kept is a `str`, so keep the message instead.
- **On a server**, each request has its own block.
- **A block inside another** puts a part of the page in another language.
- **A package may have other locales than the app**: its messages take the closest to the page's, or their first.

`tag` and `text_direction` are what HTML's `lang` and `dir` take:

```blood
"<html lang=\"${locale.tag()}\" dir=\"${locale.text_direction()}\">"
```

## Every locale

`std.Variants` on the enum lists them, for a menu of languages:

```blood
@derive(Copy, Eq, std.Variants, parla.Locale) pub enum Locale { En, PtBr, ZhHant }

for locale in Locale.values() { … }
```
