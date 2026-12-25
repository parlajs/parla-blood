---
'@parlajs/blood': patch
---

fix: plurals compile in a language whose rules CLDR leaves out, such as Tatar

They have only `other`, as CLDR says. So do the ordinals of Norwegian Nynorsk and Maltese.
