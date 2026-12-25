import type { APIRoute } from 'astro';

import { markdownUrl, pages } from '../llms.ts';
import { pageList } from '../markdown.ts';
import { description } from '../site.ts';

/** The index of the docs, as llmstxt.org lays it out. */
export const GET: APIRoute = () =>
  new Response(
    `# Parla for Blood

> ${description}

Those of the installed version ship in the package: \`blood pkg info parla\` prints its folder as \`cached\`, with them in \`docs/\`.

## Docs

${pageList(pages, markdownUrl)}
`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
