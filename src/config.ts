import type { Model } from 'messageformat';

/** Parses one message into the MF2 data model: `icu` and `mf2` of `@parlajs/format-*`. */
export interface FormatAdapter {
  readonly name: string;
  readonly parse: (source: string) => Model.Message;
}

export interface NamespaceConfig {
  readonly format: FormatAdapter;
  /** Catalog path relative to `root`, with a `{locale}` token. */
  readonly path: string;
}

export interface Config {
  /** Folder every path starts from. */
  readonly root: string;
  readonly locales: ReadonlyArray<string>;
  /** Its catalogs say which messages there are, and stand in where another locale lacks one. */
  readonly sourceLocale: string;
  /** The Blood file to write. */
  readonly outFile: string;
  /** The Blood namespace of the generated code: the package's name, or one inside it. */
  readonly bloodNamespace: string;
  readonly namespaces: Readonly<Record<string, NamespaceConfig>>;
}
