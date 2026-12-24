---
'@parlajs/blood': minor
---

feat: numbers without separators

A year or an id is an `i64` that prints as `2026`, not `2,026`, in the digits of its locale:

```blood
founded: str = "Founded in {year, number, ::group-off}",
// MessageFormat 2
founded: str = r"Founded in {$year :number useGrouping=never}",
```

Decimals, percentages and currencies take it too.
