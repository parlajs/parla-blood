---
'@parlajs/blood': patch
---

fix: a region's locale is written in its own script

`pa-PK` and `uz-AF` wrote Latin digits, those of `pa` and `uz`, where they write `۱۲۳`. The other regions that change their language's script, such as `zh-TW` and `sr-ME`, now read their own data too.
