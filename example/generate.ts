import { icu } from '@parlajs/format-icu';

import { generate } from '../src/index.ts';

generate({
  root: import.meta.dirname,
  locales: ['en', 'it', 'pl'],
  sourceLocale: 'en',
  outFile: 'messages.blood',
  bloodNamespace: 'example.messages',
  namespaces: {
    cart: { format: icu, path: 'locales/{locale}/cart.json' },
  },
});
