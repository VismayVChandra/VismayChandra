// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://vismaychandra.com',
  output: 'static',
  // Pages build to /projects/<slug>.html, which Cloudflare Pages serves at the
  // clean URL /projects/<slug> (no trailing slash, no redirect). Canonicals,
  // the sitemap and every internal link use that same form.
  trailingSlash: 'never',
  build: { inlineStylesheets: 'auto', format: 'file' },
  vite: {
    build: {
      // The hero's three.js + GSAP chunk (~200 KB gzip) is lazy-loaded on capable
      // desktops only, after the load event; don't warn about it.
      chunkSizeWarningLimit: 800,
    },
  },
});
