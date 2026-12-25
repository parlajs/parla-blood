---
'@parlajs/blood': patch
---

fix: an MF2 function after a declaration keeps its options

`useGrouping=auto` undoes a declared `never`, and `:date` and `:time` may follow `.input {$when :datetime}`.
