---
'@parlajs/blood': minor
---

feat: dates and times

A text writes a date or a time as its locale does, from Blood's own `std.time` types:

```blood
namespace app.locales.it
pub struct Order { due: str = "Scade {day, date, long}" }

Order.Message.Due { day: std.time.date(2026, 12, 24)? }.text(.It) // Scade 24 dicembre 2026
```

- A field is a `std.time.Date`, a `std.time.TimeOfDay`, or a `std.time.DateTime` where a message shows both. The app picks the time zone, as with `std.time.local`.
- Dates come in `short`, `medium`, `long` and `full`, times in `short` and `medium`. MessageFormat 2 takes `:date`, `:time` and `:datetime`.
- Dates do not compile yet in a locale whose calendar is not the Gregorian one, as Thai or Persian.
