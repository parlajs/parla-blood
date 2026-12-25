import { siteLinks } from '@parlajs/site-kit/sites.js';

export const site = 'https://parlajs.github.io';
export const base = '/parla-blood';
export const description =
  'Typed, localized messages for Blood: a macro reads ICU and MessageFormat 2 while it compiles.';
export const repo = 'https://github.com/parlajs/parla-blood';
// Node imports this module too, and has no `env`
export const dev = (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true;
export const { blog, parla } = siteLinks({ dev });

// `slug` fails the build for a page that does not exist
export const sidebar = [
  {
    label: 'Introduction',
    items: [
      { label: 'What is it?', slug: 'introduction' },
      { label: 'Getting started', slug: 'getting-started' },
      { label: 'AI agents', slug: 'agents' },
    ],
  },
  {
    label: 'Guide',
    items: [
      { label: 'Messages', slug: 'guide/messages' },
      { label: 'Plurals and selects', slug: 'guide/plurals-and-selects' },
      { label: 'Locales', slug: 'guide/locales' },
      { label: 'Errors that translate', slug: 'guide/errors' },
      { label: 'MessageFormat 2', slug: 'guide/mf2' },
      { label: 'WebAssembly', slug: 'guide/webassembly' },
      { label: 'Games', slug: 'guide/games' },
    ],
  },
  {
    label: 'Reference',
    items: [
      { label: 'The parla package', slug: 'reference/parla' },
      { label: 'What it reads', slug: 'reference/syntax' },
      { label: 'Compile errors', slug: 'reference/compile-errors' },
      { label: 'Next to Parla', slug: 'reference/next-to-parla' },
    ],
  },
  {
    label: 'Links',
    items: [
      { label: 'GitHub', link: repo },
      { label: 'Showcase', slug: 'showcase' },
      { label: 'Blog', link: blog },
      { label: 'Parla for TypeScript', link: parla },
      { label: 'Blood', link: 'https://blood-lang.org' },
    ],
  },
];
