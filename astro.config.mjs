// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const PREVIEW = process.env.PREVIEW === '1';

export default defineConfig({
  site: 'https://sulseriofarm.it',
  // Produzione: URL "puliti" (/portfolio/). Anteprima: file .html con link relativi.
  build: { format: PREVIEW ? 'file' : 'directory', inlineStylesheets: 'never', assets: PREVIEW ? 'assets' : '_astro' },
  trailingSlash: 'ignore',
  integrations: PREVIEW ? [] : [sitemap({ filter: (p) => !p.includes('/404') && !p.includes('/portfolio') })],
  devToolbar: { enabled: false },
});
