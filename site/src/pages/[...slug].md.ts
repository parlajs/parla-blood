import type { APIRoute, GetStaticPaths } from 'astro';

import { pages } from '../llms.ts';

export const getStaticPaths = (() =>
  pages.map(({ slug, markdown }) => ({ params: { slug }, props: { markdown } }))) satisfies GetStaticPaths;

/** Each docs page as Markdown, at its URL with `.md`. */
export const GET: APIRoute<{ markdown: string }> = ({ props }) =>
  new Response(props.markdown, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
