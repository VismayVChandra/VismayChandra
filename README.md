# vismaychandra.com

Portfolio of **Vismay V Chandra**, mechanical engineer and developer, drawn as a living
engineering drawing sheet: a blueprint grid, a title block, and a 3D exploded assembly where
every part is one of my projects. Scroll to explode it; click a part to open its detail sheet.

- **Live site:** https://vismaychandra.com
- **Stack:** Astro (static), TypeScript, three.js, GSAP ScrollTrigger, plain CSS, IBM Plex
- **Lighthouse:** 100 / 100 / 100 / 100 on home and project pages (mobile and desktop)

## How it works

- All content comes from three JSON files: `src/data/projects.json`, `hardware.json` and
  `site.json`. Adding a project means adding one entry there (plus optional screenshots).
- The 3D hero builds every part procedurally (no imported models) and only loads on capable
  desktops; phones, reduced motion and no-JS visitors get a build-time SVG exploded view.
- Open Graph images, `sitemap.xml` and `robots.txt` are generated at build time.
- Try **Ctrl/⌘ + K** for the command palette, and type `cad` anywhere.

## Run it locally

```powershell
npm install
```

```powershell
npm run dev
```

Then open http://localhost:4321. `npm run build` type-checks and builds into `dist/`.

Screenshots: put PNGs in `incoming/<project>/` and run `node scripts/optimize-images.mjs`
to get optimised WebP files in `public/projects/<project>/`.

## Deploy

Cloudflare Pages, rebuilt on every push to `main`. See [DEPLOY.md](DEPLOY.md).
