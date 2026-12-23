import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { icu } from '@parlajs/format-icu';
import { describe, expect, it } from 'vitest';

import { generate } from '../src/index.ts';

import { createProject, printAll } from './runBlood.ts';

describe('a message a locale lacks', () => {
  it("is the source locale's, with its plurals and the page's numbers", async () => {
    const folder = createProject('fallback');
    mkdirSync(path.join(folder, 'locales'));
    const items = '{count, plural, one {# articolo} many {# di articoli} other {# articoli}}';
    writeFileSync(path.join(folder, 'locales/it.json'), JSON.stringify({ items }));
    writeFileSync(path.join(folder, 'locales/en.json'), '{}');
    generate({
      root: folder,
      locales: ['it', 'en'],
      sourceLocale: 'it',
      outFile: 'app/messages.blood',
      bloodNamespace: 'app.messages',
      namespaces: { shop: { format: icu, path: 'locales/{locale}.json' } },
    });

    // English has no `many`, and writes a million with commas.
    const printed = await printAll({ folder, target: 'native' }, [
      'messages.shop.items(.En, count: 1000000)',
    ]);
    expect(printed).toStrictEqual(['1,000,000 di articoli']);
  });
});
