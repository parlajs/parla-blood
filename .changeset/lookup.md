---
'@parlajs/blood': minor
---

feat!: `lookup` finds a message by its key

For a key that comes from data, such as a game's items:

```blood
Items.lookup("iron_sword") // .Some(Items.Message.IronSword)
```

It gives `.None` for a key the namespace lacks, and for a message with variables. An app's own `Items.lookup` needs another name.
