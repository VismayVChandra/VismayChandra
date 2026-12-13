// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://vismaychandra.com',
  output: 'static',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'auto' },
  vite: {
    build: {
      // The hero's three.js + GSAP chunk (~200 KB gzip) is lazy-loaded on capable
      // desktops only, after the load event; don't warn about it.
      chunkSizeWarningLimit: 800,
    },
  },
});
