---
'@parlajs/blood': minor
---

feat: a currency named by a variable

A MessageFormat 2 text may take the currency from the app, as a `str`:

```blood
total: str = r"Total: {$price :currency currency=$code}",

Shop.Message.Total { price: 12.5, code: "EUR" }.text(.En) // Total: €12.50
```
