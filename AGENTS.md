# AGENTS.md

Compiles ICU and MF2 catalogs to typed Blood functions. Everything is Blood: no JavaScript or TypeScript.

## Layout

| Path           |                                                                        |
| -------------- | ---------------------------------------------------------------------- |
| `compiler/`    | The package `rossetto.compiler`: a `rossetto.json` → one `.blood` file |
| `runtime/`     | The package `rossetto`, which the generated code calls                 |
| `tools/cldr/`  | Writes `compiler/cldr_data.blood` from Unicode's JSON                  |
| `example/`     | Catalogs, their generated `messages.blood`, and a `main`               |
| `conformance/` | Generated code against JavaScript's output, native and WebAssembly     |

## Rules

- **Run `./validate.sh` before handing work over.** It generates the code again: commit what changes.
- **Never hand-edit generated code**: `messages.blood`, `languages.blood`, `numbers.blood`, `cldr_data.blood`.
- **Generated code that does not compile stops `blood build` too**, as the workspace loads whole: `git checkout` it, then fix the compiler.
- **Nothing is dropped silently**: what the compiler cannot compile fails, naming the file and the key.
- **`conformance/expected.blood` holds JavaScript's output**, from `messageformat` 4.1 and `Intl` with ICU 78.3: an expectation changes only for what those print.
- **CLDR is 48.2.0**, the data of that ICU. To update it, clone `unicode-org/cldr-json` at a tag and run
  `blood run rossetto.cldr.main -- <clone>/cldr-json compiler/cldr_data.blood`.
- **Arguments are one trailing struct**, as Blood fills it from named arguments: `items(.En, count: 3)`.
- **A name that is a keyword gets a `_`**, not `r#`: callers write it without escaping.
- **The runtime holds what no locale changes**; what one does is generated, only where a message uses it.
- **Blood is pinned** in `workspace.blood`: a pre-1.0 update may change its syntax.
- **A release** changes `version` in `runtime/` and `compiler/` and the tag in the README's install commands, then tags `vX.Y.Z`.
