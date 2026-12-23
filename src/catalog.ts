import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { Config, NamespaceConfig } from './config.ts';
import { readMessage } from './message.ts';
import type { Message } from './message.ts';

/** A message in one locale, and the locale its text comes from. */
export interface Text {
  readonly locale: string;
  readonly source: string;
  readonly message: Message;
}

export interface Entry {
  /** The namespace, the groups and the key. */
  readonly path: ReadonlyArray<string>;
  readonly texts: ReadonlyMap<string, Text>;
}

function* flatten(value: unknown, keys: ReadonlyArray<string>): Generator<[Array<string>, string]> {
  if (typeof value === 'string') {
    yield [[...keys], value];
  } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      yield* flatten(child, [...keys, key]);
    }
  } else {
    throw new Error(`${keys.join('.')} is neither a message nor a group`);
  }
}

/** Every message of one file, by its path as JSON: a key may hold a dot. */
function readCatalog(file: string, { format }: NamespaceConfig): Map<string, Omit<Text, 'locale'>> {
  const texts = new Map<string, Omit<Text, 'locale'>>();
  try {
    for (const [keys, source] of flatten(JSON.parse(readFileSync(file, 'utf8')), [])) {
      try {
        texts.set(JSON.stringify(keys), { source, message: readMessage(format.parse(source)) });
      } catch (error) {
        throw new Error(`${keys.join('.')}: ${(error as Error).message}`, { cause: error });
      }
    }
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error });
  }
  return texts;
}

/** Every message of the config's catalogs, in the source locale's order. */
export function readEntries(config: Config): Array<Entry> {
  const { locales, sourceLocale, root } = config;
  if (!locales.includes(sourceLocale)) {
    throw new Error(`the source locale ${sourceLocale} is not in locales`);
  }
  return Object.entries(config.namespaces).flatMap(([name, namespace]) => {
    const catalogs = new Map(
      locales.map((locale) => {
        const file = path.resolve(root, namespace.path.replaceAll('{locale}', locale));
        return [locale, readCatalog(file, namespace)];
      }),
    );
    const sources = catalogs.get(sourceLocale) ?? new Map<string, never>();
    for (const [locale, texts] of catalogs) {
      const extra = [...texts.keys()].find((key) => !sources.has(key));
      if (extra !== undefined) {
        const key = (JSON.parse(extra) as Array<string>).join('.');
        throw new Error(`${name}: ${key} is in ${locale}, but not in ${sourceLocale}`);
      }
    }
    return [...sources].map(([key, source]): Entry => {
      const texts = locales.map((locale): [string, Text] => {
        const own = catalogs.get(locale)?.get(key);
        return [locale, own ? { ...own, locale } : { ...source, locale: sourceLocale }];
      });
      return { path: [name, ...(JSON.parse(key) as Array<string>)], texts: new Map(texts) };
    });
  });
}
