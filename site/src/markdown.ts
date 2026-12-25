/**
 * @file The docs as plain Markdown, for coding agents: the site serves it, and `parla/docs/` ships it.
 * Node imports this module too, so it imports no Astro.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { base, sidebar, site } from './site.ts';

export interface Page {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly markdown: string;
}

/** Where a link to a page goes, given its slug and `#hash`. */
type Href = (slug: string, hash: string) => string;

const DOCS = 'site/src/content/docs';

/** The sidebar's pages, in its order: the home page and the showcase are not docs. */
const slugs = sidebar
  .flatMap(({ items }) => items)
  .flatMap((item) => (item.slug !== undefined && item.slug !== 'showcase' ? [item.slug] : []));

/** The code of a `<Code>`: a file imported as `?raw`, or what follows a mark in it. */
function codeOf(expression: string, files: ReadonlyMap<string, string>): string {
  const { name = '', mark } =
    /^(?<name>\w+)(?:\.slice\(\w+\.indexOf\('(?<mark>.*)'\)\))?\.trimEnd\(\)$/.exec(expression)?.groups ?? {};
  const code = files.get(name);
  if (code === undefined) {
    throw new Error(`cannot read the code in {${expression}}`);
  }
  return code.slice(mark === undefined ? 0 : code.indexOf(mark)).trimEnd();
}

function readPage(slug: string, root: string, href: Href): Page {
  const file = path.join(root, DOCS, `${slug}.mdx`);
  const { frontmatter = '', body = '' } =
    /^---\n(?<frontmatter>.*?)\n---\n(?<body>.*)$/s.exec(readFileSync(file, 'utf8'))?.groups ?? {};
  const field = (key: string): string => {
    const { value } = new RegExp(`^${key}: (?<value>.*)$`, 'm').exec(frontmatter)?.groups ?? {};
    if (value === undefined) {
      throw new Error(`${file} has no ${key}`);
    }
    return value;
  };

  const files = new Map<string, string>();
  /** A line of prose: components become Markdown, or nothing, and links go through `href`. */
  const prose = (line: string): ReadonlyArray<string> => {
    const raw = /^import (?<name>\w+) from '(?<from>.*)\?raw';$/.exec(line)?.groups;
    if (raw) {
      files.set(raw['name'] ?? '', readFileSync(path.join(path.dirname(file), raw['from'] ?? ''), 'utf8'));
      return [];
    }
    if (/^import .* from '.*';$|^<\/?Steps>$/.test(line)) {
      return [];
    }
    const code = /^<Code lang="(?<lang>\w+)"(?: title="(?<title>[^"]*)")?(?: wrap)? code=\{(?<code>.*)\} \/>$/.exec(line)
      ?.groups;
    if (code) {
      const title = code['title'] === undefined ? '' : ` title="${code['title']}"`;
      return [`\`\`\`${code['lang']}${title}`, codeOf(code['code'] ?? '', files), '```'];
    }
    if (/^\s*<\/?[A-Z]/.test(line)) {
      throw new Error(`${file}: no Markdown for ${line}`);
    }
    return [
      line.replaceAll(/\]\(\/(?<slug>[^)#]*?)\/?(?<hash>#[^)]*)?\)/g, (_, to: string, hash = '') =>
        // What is not docs stays on the site
        `](${slugs.includes(to) ? href(to, hash) : `${site}${base}/${to}/${hash}`})`,
      ),
    ];
  };

  let fenced = false;
  const lines = body.split('\n').flatMap((line) => {
    const fence = line.trimStart().startsWith('```');
    fenced = fence ? !fenced : fenced;
    return fence || fenced ? [line] : prose(line);
  });
  const title = field('title');
  const description = field('description');
  const text = lines
    .join('\n')
    .trim()
    .replaceAll(/\n{3,}/g, '\n\n');
  return { slug, title, description, markdown: `# ${title}\n\n${description}\n\n${text}\n` };
}

/** The docs of the repository in the folder `root`, whose links `href` gives for each page. */
export const readPages = (root: string, href: (from: string) => Href): ReadonlyArray<Page> =>
  slugs.map((slug) => readPage(slug, root, href(slug)));

/** A list of pages, one link and description each: the shape of `llms.txt`. */
export const pageList = (pages: ReadonlyArray<Page>, href: Href): string =>
  pages.map(({ slug, title, description }) => `- [${title}](${href(slug, '')}): ${description}`).join('\n');
