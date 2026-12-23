import { baseConfig } from '@marcalexiei/oxlint-config/base';
import { nodeConfig } from '@marcalexiei/oxlint-config/node';
import { typescriptConfig } from '@marcalexiei/oxlint-config/typescript';
import { vitestConfig } from '@marcalexiei/oxlint-config/vitest';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [baseConfig, typescriptConfig, nodeConfig],

  env: { node: true },

  options: { denyWarnings: true },

  rules: {
    // Comparator pairs, loop indexes and the discarded argument are single letters by convention.
    'id-length': ['error', { exceptions: ['_', 'a', 'b', 'i', 'n'], properties: 'never' }],

    // A module exports next to what it defines, so its shape reads top to bottom.
    'import/exports-last': 'off',
  },

  overrides: [
    {
      files: ['tests/*.spec.ts'],
      ...vitestConfig,
      // Enabling `jest` alongside `vitest` reports every shared rule twice.
      plugins: ['vitest'],
    },
  ],
});
