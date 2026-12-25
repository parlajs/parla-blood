# What it reads

The ICU and MessageFormat 2 that compile, and what is refused.

|                | ICU                                | MessageFormat 2                       |
| -------------- | ---------------------------------- | ------------------------------------- |
| A variable     | `{name}`                           | `{$name}`                             |
| An integer     | `{n, number}`                      | `{$n :integer}`, `{$n :number}`       |
| No separators  | `{n, number, ::group-off}`         | `{$n :number useGrouping=never}`      |
| Two decimals   | `{n, number, ::.00}`               | `{$n :number minimumFractionDigits=2 maximumFractionDigits=2}` |
| A percentage   | `{n, number, percent}`             | `{$n :percent}`                       |
| A currency     | `{n, number, ::currency/EUR}`      | `{$n :currency currency=EUR}`         |
| A date         | `{day, date, long}`                | `{$day :date length=long}`            |
| A time         | `{at, time, short}`                | `{$at :time}`                         |
| A plural       | `{n, plural, one {…} other {…}}`   | `.input {$n :number} .match $n …`     |
| An ordinal     | `{n, selectordinal, …}`            | `{$n :number select=ordinal}`         |
| An exact match | `=0`                               | `0`, `select=exact`                   |
| A select       | `{role, select, admin {…} other {…}}` | `.input {$role :string} .match $role …` |

A variable's name becomes a field's, so it takes letters, digits and `_`, with no digit first: `{userName}` makes a field `userName`, and `{0}` does not compile.

## Digits

A number takes the digits of its locale: 12345 is `۱۲٬۳۴۵` in Persian and `१२,३४५` in Marathi. A `str` prints as you pass it, so a year in `{year}` keeps the digits it has.

## Decimals

A text that asks for digits after the point, a percentage or a currency makes its field an `f64`:

| ICU style                   | 1234.5 in Italian | What it asks for                    |
| --------------------------- | ----------------- | ----------------------------------- |
| `::.00`                     | `1234,50`         | Two digits                          |
| `::.0#`                     | `1234,5`          | One digit, or two                   |
| `::.`                       | `1235`            | None                                |
| `percent`, `::percent`      | `123.450%`        | A percentage: 0.25 is `25%`         |
| `::percent .0`              | `123.450,0%`      | A percentage with one digit         |
| `::currency/EUR`            | `1234,50 €`       | A currency, with the digits it uses |
| `::currency/EUR .`          | `1235 €`          | A currency without cents            |

- In MF2, `:number` and `:percent` take `minimumFractionDigits` and `maximumFractionDigits`.
- In MF2, `:currency` takes `currency` and `fractionDigits`.
- `group-off` and `useGrouping=never` go with any of these: `::currency/EUR group-off` is `12345,00 €`.
- A text may name any currency in use today: another code does not compile.
- In MF2, a variable may name it, `{$price :currency currency=$code}`: `code` is then a `str`, as `"EUR"`. A code not in use prints as it is: `XYZ 12.50`.
- A half rounds away from zero, as in JavaScript: 1.005 with `::.00` is `1.01`.
- `{n, number}` takes an integer, unless another text of the same message asks for decimals of `n`: it then writes up to three digits.

## Dates and times

What the texts of a message ask of a variable makes its type, from Blood's `std.time`:

| The texts ask for            | The field is a       |
| ---------------------------- | -------------------- |
| A date                       | `std.time.Date`      |
| A time                       | `std.time.TimeOfDay` |
| Both, or MF2's `:datetime`   | `std.time.DateTime`  |

```blood
namespace app.locales.it
pub struct Order { sent: str = "Spedito {when, date, long} alle {when, time, short}" }

let when = std.time.local(order.sent_at)?
Order.Message.Sent { when }.text(.It) // Spedito 24 dicembre 2026 alle 14:05
```

A message shows the date and time it gets, so the app picks the time zone:

- `std.time.utc(t)` for UTC
- `std.time.local(t)` for the machine's zone
- `zone.date_time_at(t)` for a zone by name, with Blood's `time` package

| Length   | A date in Italian            | A time     |
| -------- | ---------------------------- | ---------- |
| `short`  | `24/12/26`                   | `14:05`    |
| `medium` | `24 dic 2026`                | `14:05:09` |
| `long`   | `24 dicembre 2026`           | Refused    |
| `full`   | `giovedì 24 dicembre 2026`   | Refused    |

- Without a length, a date is `medium`. A time is `medium` in ICU and `short` in MF2, as in Parla.
- In MF2, `:date` takes `length` or `style`, and `:time` takes `style`. `:datetime` takes `dateLength` or `dateStyle`, and `timeStyle`.
- `:datetime` joins the two as the locale does: `24 dic 2026, 14:05`.
- Persian, Pashto, Thai and the few others whose calendar is not the Gregorian one take times, but no dates yet.

## Refused, for now

Each of these is a compile error, never dropped in silence:

- Units
- A `long` or `full` time, which names its zone, and date skeletons, as `::yMMMd`
- Dates in a calendar that is not the Gregorian one
- A currency's narrow symbol, name or code, and in ICU one that a variable names
- Markup, as `<b>` or `{#b}`
- A plural of a decimal
- Number options but the digits after the point and the separators
- ICU's `offset`

Plural rules, number and date formats are Unicode's CLDR 48.2.0. The tests compare the output with JavaScript's, for every plural rule CLDR has. Where `Intl` writes other currencies as the locale's own, as in `en-DE`, Parla follows CLDR, as it does for the 24-hour clock of Kurdish in Iraq.
