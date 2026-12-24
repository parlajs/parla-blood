---
'@parlajs/blood': patch
---

fix: MF2 `:number` on a percentage or a currency does not compile

`.input {$x :percent} {{{$x :number}}}` printed a percentage, where the standard's own implementation prints a plain number.
