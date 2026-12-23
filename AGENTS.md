# AGENTS.md

Compiles ICU and MF2 catalogs to typed Blood functions.

## Layout

| Path       |                                                              |
| ---------- | ------------------------------------------------------------ |
| `src/`     | The generator, in TypeScript: catalogs → one `.blood` file   |
| `runtime/` | The Blood package `vena`, which the generated code calls     |
| `example/` | Catalogs, their generated `messages.blood`, and a `main`     |
| `tests/`   | Specs that compile and run Blood projects written in `.tmp/` |

## Rules

- **Run `pnpm validate` before handing work over.**
- **Never hand-edit `example/messages.blood`**: run `node example/generate.ts`.
- **Nothing is dropped silently**: what the generator cannot compile throws, naming the file and the key.
- **The output is compared with JavaScript's**: messages with `messageformat`, plurals and integers with `Intl`.
- **Every comparison runs natively and in WebAssembly**, from the same program (`tests/runBlood.ts`).
- **CLDR stays at the version of Node's ICU**, so `.nvmrc` pins Node exactly: another may fail that comparison. `process.versions.cldr` may say less: Node 26.15 says 48.0 and has 48.2's data.
- **Arguments are one trailing struct**, as Blood fills it from named arguments: `items(.En, count: 3)`.
- **A name that is a keyword gets a `_`**, not `r#`: callers write it without escaping.
- **The runtime holds what no locale changes**; what one does is generated, only where a message uses it.
- **Blood is pinned** in `workspace.blood`: a pre-1.0 update may change its syntax.
