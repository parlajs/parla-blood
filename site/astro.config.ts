import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';

import { expressiveCode } from '@parlajs/site-kit/expressiveCode.ts';
import grammar from '@parlajs/site-kit/grammar/blood.tmLanguage.json' with { type: 'json' };
import { baseLinks, localLinks } from '@parlajs/site-kit/links.ts';

import { base, description, dev, repo, sidebar, site } from './src/site.ts';

export default defineConfig({
  site,
  base,
  // The port Parla's other sites link in dev.
  server: { port: 4322 },
  markdown: { processor: unified({ rehypePlugins: [[baseLinks, { base }], [localLinks, { dev }]] }) },
  integrations: [
    starlight({
      title: 'Parla for Blood',
      description,
      logo: {
        light: '../.github/assets/logo.svg',
        dark: '../.github/assets/logo-dark.svg',
        replacesTitle: true,
      },
      favicon: '/icon.svg',
      head: [
        { tag: 'meta', attrs: { property: 'og:image', content: `${site}${base}/socialImage.png` } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: 'Parla for Blood' } },
      ],
      social: [{ icon: 'github', label: 'GitHub', href: repo }],
      editLink: { baseUrl: `${repo}/edit/main/site/src/content/docs/` },
      // The grammar is Blood's own, from its repository's editors/textmate
      expressiveCode: { ...expressiveCode, shiki: { langs: [{ ...grammar, name: 'blood' } as never] } },
      components: { ThemeSelect: './src/components/ThemeSelect.astro' },
      customCss: ['@parlajs/site-kit/starlight.css', './src/styles/theme.css', './src/styles/site.css'],
      plugins: [starlightLinksValidator({ components: [['FeatureCard', 'href']] })],
      sidebar,
    }),
  ],
});
