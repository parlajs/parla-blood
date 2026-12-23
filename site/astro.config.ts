import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';

import { baseLinks } from './src/baseLinks.ts';
import grammar from './src/grammar/blood.tmLanguage.json' with { type: 'json' };
import { base, description, repo, sidebar, site } from './src/site.ts';

export default defineConfig({
  site,
  base,
  // The logos are in the repository's .github, which the dev server refuses otherwise
  vite: { server: { fs: { allow: ['..'] } } },
  markdown: { processor: unified({ rehypePlugins: [[baseLinks, { base }]] }) },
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
      social: [{ icon: 'github', label: 'GitHub', href: repo }],
      editLink: { baseUrl: `${repo}/edit/main/site/src/content/docs/` },
      // Code on the page's own background, as Parla's site
      expressiveCode: {
        themes: ['github-dark-dimmed', 'github-light'],
        // The grammar is Blood's own, from its repository's editors/textmate
        shiki: { langs: [{ ...grammar, name: 'blood' } as never] },
        styleOverrides: {
          codeBackground: 'var(--sl-color-black)',
          borderColor: 'var(--sl-color-gray-5)',
          borderRadius: '0.75rem',
          frames: { shadowColor: 'transparent', editorTabBarBackground: 'var(--sl-color-gray-7)' },
        },
      },
      components: { ThemeSelect: './src/components/ThemeSelect.astro' },
      customCss: ['./src/styles/theme.css', './src/styles/site.css'],
      plugins: [starlightLinksValidator({ components: [['FeatureCard', 'href']] })],
      sidebar,
    }),
  ],
});
