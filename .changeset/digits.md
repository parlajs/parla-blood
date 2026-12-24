---
'@parlajs/blood': minor
---

feat: every locale's own digits

A number in Persian, Bengali, Marathi, Burmese or the Arabic of Egypt, among others, takes that locale's digits. Before, such a message did not compile:

```blood
namespace app.locales.fa
pub struct Cart { items: str = "{count, number} کالا" }

Cart.Message.Items { count: 12345 }.text(.Fa) // ۱۲٬۳۴۵ کالا
```

A `str` still prints as you pass it.
