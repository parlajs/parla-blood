---
'@parlajs/blood': patch
---

fix: compile errors quote the locales and variables they name

"hello: has no text in it" is now "hello: has no text in `it`, which is not `partial`".
