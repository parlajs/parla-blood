# Compile errors

What Blood says when a message is wrong.

A wrong message stops `blood check`, naming the key and the locale:

```ansi
rejected derive_attr: hello: it: the text reads `nome`, which the first locale's does not
  hint: from `@derive` on `app.Greetings`
```

The tests keep a list of namespaces that must not compile. These are their errors, by namespace:

```txt
BorrowedText: count: tlh, with the text of `en`: CLDR has no numbers for tlh
BrokenIcu: hello: en: ICU needs "}" or "," after {name, at 8
BrokenMf2: hello: en: MF2 "}" is missing, at 9
EnumCatalog: it: a catalog is a struct
IntegerAndDecimal: left: it: `n` is read both as an integer and as a decimal
LocaleInCapitals: EnUS: is no language tag: write `en-US` as `EnUs`, and `zh-Hant` as `ZhHant`
LocaleNotAnEnum: locale: is not an enum
LocaleStruct: locales are the variants of an enum
LocaleWithFields: Other: a locale has no fields
NoCatalog: no field `it`, for the locale `It`
NoDateStyle: due: it: `day` is a date, and this text does not say how to write it
NoDefault: hello: en: a text is a str with a default
NoFieldName: hello: en: `user-name` cannot name a field: use letters, digits and _, and no digit first
NoLocale: no field locale, whose type is the enum of locales
NoMessageName: _1: names no message: it needs a letter first
NoSourceText: hello: `it` has a text, and `en` has none
NoSuchCurrency: price: en: "EURO" is no currency in use
NoSuchLocale: fr: is no locale
NoSuchNumbers: count: tlh: CLDR has no numbers for tlh
NoSuchPlurals: count: tlh: CLDR has no cardinal plurals for tlh
NoText: hello: has no text in `it`, which is not `partial`
NoTexts: `en` has no texts
NotACatalog: it: is neither the enum of locales nor a catalog
NotAStruct: a namespace is a struct
NotAText: hello: en: a text is a str with a default
NotGregorian: due: fa: the calendar of fa is not supported yet
NumberedVariable: hello: en: `0` cannot name a field: use letters, digits and _, and no digit first
PartialField: it: `partial` goes on `It`, in the enum of locales
PartialSource: En: the first locale has every text
SameMessage: step1: is the message `Step1`, as `step_1` is
TwoKinds: whose: it: `who` is read both as a string and as a number
UnknownVariable: hello: it: the text reads `nome`, which the first locale's does not
Unsupported: hello: en: ICU duration is not supported yet, at 15
```

And these are the namespaces, with their catalogs:

```blood
pub struct Hello { hello: str = "Ciao" }

pub struct Empty {}

@derive(parla.Icu) pub struct NoText { locale: Locale, en: Hello, it: Empty }

@derive(parla.Icu) pub struct PartialField { locale: Locale, en: Hello, @parla.Locale(partial: true) it: Empty }

@derive(parla.Icu) pub struct NoSourceText { locale: Locale, en: Empty, it: Hello }

@derive(Copy, parla.Locale) pub enum PartialSource { @parla.Locale(partial: true) En, It }

pub struct NoDefaultEn { hello: str }

@derive(parla.Icu) pub struct NoDefault { locale: Locale, en: NoDefaultEn, it: Hello }

pub struct NotATextEn { hello: i64 = 1 }

@derive(parla.Icu) pub struct NotAText { locale: Locale, en: NotATextEn, it: Hello }

@derive(parla.Icu) pub struct NoCatalog { locale: Locale, en: Hello }

@derive(parla.Icu) pub struct NoSuchLocale { locale: Locale, en: Hello, it: Hello, fr: Hello }

@derive(parla.Icu) pub struct NotACatalog { locale: Locale, en: Hello, it: str }

@derive(parla.Icu) pub struct EnumCatalog { locale: Locale, en: Hello, it: Locale }

@derive(parla.Icu) pub struct NoLocale { en: Hello, it: Hello }

@derive(parla.Icu) pub struct LocaleNotAnEnum { locale: Hello, en: Hello, it: Hello }

@derive(parla.Icu) pub enum NotAStruct { En, It }

@derive(parla.Locale) pub enum LocaleWithFields { En, Other { tag: str } }

@derive(parla.Locale) pub enum LocaleInCapitals { En, EnUS }

@derive(parla.Locale) pub struct LocaleStruct { pub tag: str }

pub struct UnknownVariableEn { hello: str = "Hi {name}" }

pub struct UnknownVariableIt { hello: str = "Ciao {nome}" }

@derive(parla.Icu) pub struct UnknownVariable { locale: Locale, en: UnknownVariableEn, it: UnknownVariableIt }

pub struct TwoKindsEn { whose: str = "{who, select, she {her} other {them}}" }

pub struct TwoKindsIt { whose: str = "{who, plural, other {#}}" }

@derive(parla.Icu) pub struct TwoKinds { locale: Locale, en: TwoKindsEn, it: TwoKindsIt }

pub struct IntegerAndDecimalEn { left: str = "{n, plural, one {# kilo} other {# kilos}}" }

pub struct IntegerAndDecimalIt { left: str = "{n, number, ::.0} chili" }

@derive(parla.Icu) pub struct IntegerAndDecimal { locale: Locale, en: IntegerAndDecimalEn, it: IntegerAndDecimalIt }

pub struct BrokenIcuEn { hello: str = "Hi {name" }

@derive(parla.Icu) pub struct BrokenIcu { locale: Locale, en: BrokenIcuEn, it: Hello }

pub struct BrokenMf2En { hello: str = r"Hi {$name" }

@derive(parla.Mf2) pub struct BrokenMf2 { locale: Locale, en: BrokenMf2En, it: Hello }

pub struct UnsupportedEn { hello: str = "{left, duration}" }

@derive(parla.Icu) pub struct Unsupported { locale: Locale, en: UnsupportedEn, it: Hello }

@derive(Copy, parla.Locale) pub enum Page { En, @parla.Locale(partial: true) Tlh }

pub struct NoSuchNumbersEn { count: str = "{n, number}" }

@derive(parla.Icu) pub struct BorrowedText { locale: Page, en: NoSuchNumbersEn, tlh: Empty }

@derive(Copy, parla.Locale) pub enum Klingon { Tlh }

pub struct NoSuchPluralsTlh { count: str = "{n, plural, one {1} other {2}}" }

@derive(parla.Icu) pub struct NoSuchPlurals { locale: Klingon, tlh: NoSuchPluralsTlh }

@derive(parla.Icu) pub struct NoSuchNumbers { locale: Klingon, tlh: NoSuchNumbersEn }

pub struct NoSuchCurrencyEn { price: str = "{n, number, ::currency/EURO}" }

@derive(parla.Icu) pub struct NoSuchCurrency { locale: Locale, en: NoSuchCurrencyEn, it: NoSuchCurrencyEn }

pub struct NoDateStyleEn { due: str = "{day, date}" }

pub struct NoDateStyleIt { due: str = "{day}" }

@derive(parla.Icu) pub struct NoDateStyle { locale: Locale, en: NoDateStyleEn, it: NoDateStyleIt }

@derive(Copy, parla.Locale) pub enum Calendars { En, Fa }

@derive(parla.Icu) pub struct NotGregorian { locale: Calendars, en: NoDateStyleEn, fa: NoDateStyleEn }

@derive(Copy, parla.Locale) pub enum One { En }

pub struct NumberedVariableEn { hello: str = "Hi {0}" }

@derive(parla.Icu) pub struct NumberedVariable { locale: One, en: NumberedVariableEn }

pub struct NoFieldNameEn { hello: str = r"Hi {$user-name}" }

@derive(parla.Mf2) pub struct NoFieldName { locale: One, en: NoFieldNameEn }

pub struct SameMessageEn { step_1: str = "One", step1: str = "Uno" }

@derive(parla.Icu) pub struct SameMessage { locale: One, en: SameMessageEn }

pub struct NoMessageNameEn { _1: str = "One" }

@derive(parla.Icu) pub struct NoMessageName { locale: One, en: NoMessageNameEn }

@derive(parla.Icu) pub struct NoTexts { locale: One, en: Empty }
```

## A call with no page

`t` writes in [the page's locale](../guide/locales.md#the-page), so a function that calls it says so:

```ansi
rejected service_wiring: this call needs `parla.Page`, which the enclosing definition does not hold
```

Add `needs { parla.Page }` after its return type, or `provide { Locale.Page(locale) } { … }` where the page starts.

## A namespace that is too big

Blood limits what one macro may do. Past [some size](../guide/messages.md#how-many-fit-in-a-namespace) it stops with one of these, which name no message:

- `names: walk visit limit`
- `plan wired visit limit`
- `VM byte cap spent`
- `step_budget_exceeded`
- `plan expression node budget`
- `reflection: adaptation exceeded 1000000 steps`

Split the namespace in two.
