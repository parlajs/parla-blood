/**
 * @file Writes the docs as Markdown into `parla/docs/`, so a coding agent reads those of the installed
 * version, starting from `agents.md`. They are committed, as Blood fetches a package from its tag.
 */

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { pageList, readPages } from './src/markdown.ts';

const START = 'agents';
const root = path.join(import.meta.dirname, '..');
const out = path.join(root, 'parla/docs');
const linkFrom =
  (from: string) =>
  (slug: string, hash: string): string =>
    `${path.posix.relative(path.posix.dirname(from), slug)}.md${hash}`;
const pages = readPages(root, linkFrom);
const others = pages.filter(({ slug }) => slug !== START);

rmSync(out, { recursive: true, force: true });
for (const { slug, markdown } of pages) {
  const list = slug === START ? `\n## Pages\n\n${pageList(others, linkFrom(START))}\n` : '';
  const target = path.join(out, `${slug}.md`);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, `${markdown}${list}`);
}
