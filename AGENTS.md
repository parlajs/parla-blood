# AGENTS.md

Typed, localized messages for Blood: a macro reads ICU and MF2 text while it compiles. Everything but `site/` and the release tooling is Blood.

## Layout

| Path           |                                                                         |
| -------------- | ----------------------------------------------------------------------- |
| `parla/`       | The package: the derivers, the parsers, CLDR, and what derived code calls |
| `tools/cldr/`  | Writes `parla/cldr_data.blood` from Unicode's JSON                      |
| `example/`     | Messages in three languages, and a `main`                               |
| `conformance/` | Derived code against JavaScript's output, native and WebAssembly        |
| `refusals/`    | Namespaces that must not compile, against their errors                  |
| `limits/`      | A big namespace that must compile                                       |
| `site/`        | The docs (Starlight) and the showcase, whose messages run as WebAssembly |

## Rules

- **Run `./validate.sh` before handing work over**, and `pnpm typecheck && pnpm site:build` where `site/` changed.
- **Never hand-edit `parla/cldr_data.blood`.** CLDR is 48.2.0. To update it, clone `unicode-org/cldr-json` at a tag and run
  `blood run parla.cldr.main -- <clone>/cldr-json parla/cldr_data.blood`.
- **Never hand-edit `parla/docs/`**: `pnpm site:build` writes it from the site's pages, for coding agents. Commit it: Blood fetches what a tag has. A new component in a page needs a rule in `site/src/markdown.ts`.
- **Nothing is dropped silently**: what a deriver cannot compile it refuses, naming the key and the locale.
  A parser's new refusal goes in `parla/parser_tests.blood`, and a deriver's in `refusals/`: `./refusals/check.sh --write` writes the errors, so read the diff.
- **`conformance/expected.blood` holds JavaScript's output**, from `messageformat` 4.1, `intl-messageformat` 12.2 and `Intl` with ICU 78.3 (dates are its `dateStyle` and `timeStyle`, as in Parla): an expectation changes only for what those print. One differs on purpose: `::currency/EUR .#` may write no cents, as in ICU, where `intl-messageformat` writes one.
- **A namespace is Parla's**: a catalog per locale with the same keys, and types that come from the texts. A catalog is a struct whose defaults are the texts, as a macro sees those and cannot read a file.
- **Only `parla.Icu`, `parla.Mf2`, `parla.Locale` and `parla.Page` are public**: what derived code calls is `priv` and listed in a deriver's `uses`.
- **The generated enum is `{T}.Message`**: Blood cannot name an output by an attribute yet.
- **`{T}.lookup` finds only messages without variables**: a key from data brings no values, and the docs say so.
- **The page's locale is a service**, `parla.Page`: Blood has no globals, and no generic services, so it holds a tag and not the app's enum.
  Its layer is `{Locale}.Page`, as four letters name no language: `{Locale}.In` was one.
- **Blood caps a derive**: 64 MiB, 50 million steps, and the size of what it writes, whatever `@budget` says. In `parla/`, keep what runs per text small: a plural rule is a call, not its conditions.
  In a macro, binding `catalogs[at]` copies it, and a write to a field copies its whole struct.
- **The site shows real source**: `site/demo/` runs in its showcase, and its pages import `refusals/`. `pnpm site:dev` and `pnpm site:build` compile the demo first.
- **Blood is pinned** in `workspace.blood`: a pre-1.0 update may change its syntax and its macros.
- **A change users see adds a changeset**: `pnpm changeset`, for `@parlajs/blood`. Its first line is a conventional commit with no scope (`feat: currencies`),
  then what a user must do, if anything. Before 1.0, breaking is `minor`, with a `!` (`feat!: …`).
- **A release is the merge of the `chore: release` PR**, which CI opens and which `version.sh` fills: CI then tags `vX.Y.Z`, writes the GitHub release, and deploys the site.
