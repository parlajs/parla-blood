# Games

Game logic returns messages, and only what draws knows the language.

[A message is a value](messages.md#a-message-is-a-value), so a game's logic returns messages and only its drawing calls `t`:

```blood title="game_tests.blood"
namespace example

@derive(parla.Icu) priv struct Hud { locale: Locale, en: locales.en.Hud, it: locales.it.Hud, pl: locales.pl.Hud }

@derive(parla.Icu) priv struct Items { locale: Locale, en: locales.en.Items, it: locales.it.Items, pl: locales.pl.Items }

/// A message of any namespace, for what shows them all: a queue of toasts, a label.
@derive(Eq) priv enum Line { Hud(Hud.Message), Items(Items.Message) }

priv fn Line.t(line: Line) -> str needs { parla.Page } {
    match line { .Hud(message) => Hud.t(message), .Items(message) => Items.t(message) }
}

/// The game's logic says what happened, in no language. `item` is a key from the game's data.
priv fn loot(coins: i64, item: str) -> Vec<Line> {
    let toasts: Vec<Line> = [.Hud(.Coins { coins })]
    if Items.lookup(item) is .Some(message) { toasts.push(.Items(message)) }
    toasts
}

/// Only what draws knows the language.
priv fn draw_toasts(toasts: Vec<Line>, locale: Locale) -> Vec<str> {
    provide { Locale.Page(locale) } { [toast.t() for toast in toasts] }
}

test "the logic of a game says messages, which any language draws" {
    let toasts = loot(3, "iron_sword")
    assert toasts == [.Hud(.Coins { coins: 3 }), .Items(.IronSword)]
    assert draw_toasts(toasts, .En) == ["3 coins", "Iron sword"]
    assert draw_toasts(toasts, .It) == ["3 monete", "Spada di ferro"]
}

test "a key the catalogs lack is no message" { assert loot(1, "iron_swords") == [.Hud(.Coins { coins: 1 })] }
```

- **Logic names no language**: `loot` needs no service, so it runs in any task.
- **An enum of your own joins namespaces**, for a queue that shows messages of several.
- **To switch language**, draw the next frame with another locale: what is in the queue follows.
- **A key from the game's data** goes through [`lookup`](messages.md#a-key-from-data).

## Every frame

Calling `t` for each text of each frame is fine. A message with variables makes a new string, so a screen with thousands may keep them: write one again when its message changes, or `parla.Page.tag()` does.

## Many texts

- **A namespace per feature**, chapter or character, as each has [a limit](messages.md#how-many-fit-in-a-namespace).
- **Every language is in the program**: there is no download per language yet, nor texts loaded at run time, as for mods.
