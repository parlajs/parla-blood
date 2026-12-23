# AGENTS.md

Typed, localized messages for Blood: a macro reads ICU and MF2 text while it compiles. Everything but `site/` is Blood.

## Layout

| Path           |                                                                         |
| -------------- | ----------------------------------------------------------------------- |
| `parla/`       | The package: the derivers, the parsers, CLDR, and what derived code calls |
| `tools/cldr/`  | Writes `parla/cldr_data.blood` from Unicode's JSON                      |
| `example/`     | Messages in three languages, and a `main`                               |
| `conformance/` | Derived code against JavaScript's output, native and WebAssembly        |
| `refusals/`    | Enums that must not compile, against their errors                       |
| `site/`        | The docs (Starlight) and the showcase, whose messages run as WebAssembly |

## Rules

- **Run `./validate.sh` before handing work over**, and `pnpm typecheck && pnpm build` in `site/` where that changed.
- **Never hand-edit `parla/cldr_data.blood`.** CLDR is 48.2.0. To update it, clone `unicode-org/cldr-json` at a tag and run
  `blood run parla.cldr.main -- <clone>/cldr-json parla/cldr_data.blood`.
- **Nothing is dropped silently**: what a deriver cannot compile it refuses, naming the message and the locale.
  A new refusal goes in `refusals/`: `./refusals/check.sh --write` writes the errors, so read the diff.
- **`conformance/expected.blood` holds JavaScript's output**, from `messageformat` 4.1 and `Intl` with ICU 78.3: an expectation changes only for what those print.
- **The app declares the trait**: only it knows its locales, and a deriver's attributes are a struct. `uses` names that struct too, or the deriver cannot see a locale it lacks.
- **Blood caps a derive**: 64 MiB, 50 million steps, and the size of what it writes, whatever `@budget` says. In `parla/`, keep what runs per text small: a plural rule is a call, not its conditions.
- **The site shows real source**: `site/demo/` runs in its showcase, and its pages import `refusals/`. `pnpm dev` and `pnpm build` in `site/` compile the demo first.
- **Blood is pinned** in `workspace.blood`: a pre-1.0 update may change its syntax and its macros.
- **A release** changes `version` in `parla/` and the tag in the install commands of the README and the site, then tags `vX.Y.Z`.
