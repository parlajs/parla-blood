---
'@parlajs/blood': minor
---

feat: currencies

A text that names one writes a price as its locale does, from an `f64`:

```blood
namespace app.locales.it
pub struct Cart { total: str = "Totale: {price, number, ::currency/EUR}" }

Cart.Message.Total { price: 1234.5 }.text(.It) // Totale: 1234,50 €
```

- ICU takes `::currency/EUR`, and digits with it, as `::currency/EUR .` for none. MessageFormat 2 takes `:currency`, with `currency` and `fractionDigits`.
- Any currency in use today works. A code that is not in use does not compile.
