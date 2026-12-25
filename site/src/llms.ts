import { fileURLToPath } from 'node:url';

import { root } from 'astro:config/server';

import { readPages } from './markdown.ts';
import { base, site } from './site.ts';

export const markdownUrl = (slug: string, hash = ''): string => `${site}${base}/${slug}.md${hash}`;

/** The docs, each linking to the others' Markdown. */
export const pages = readPages(fileURLToPath(new URL('..', root)), () => markdownUrl);
