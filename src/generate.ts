import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { readEntries } from './catalog.ts';
import type { Config } from './config.ts';
import { emit } from './emit.ts';

/** Compiles the config's catalogs to Blood and writes its `outFile`. */
export function generate(config: Config): void {
  const code = emit(readEntries(config), config);
  const file = path.resolve(config.root, config.outFile);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, code);
}
