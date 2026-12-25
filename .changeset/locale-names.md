---
'@parlajs/blood': minor
---

feat!: a locale whose name is no language tag does not compile

`EnUS` was read as `en-u-s` in silence. Write `en-US` as `EnUs`.
