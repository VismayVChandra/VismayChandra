# PROGRESS

| Wave | Scope | Status |
|---|---|---|
| 1 | Foundation and drawing sheet | ✅ Done (2026-12-13) |
| 2 | Project detail sheets + mode toggle | ⏳ Not started |
| 3 | Exploded assembly hero (3D) | ⏳ Not started |
| 4 | Signature interactions and polish | ⏳ Not started |
| 5 | SEO, performance and deploy | ⏳ Not started |

---

## Wave 1: what was built

- **Astro 7 + TypeScript (strict)**, static output, zero client JS so far.
- **Data** (single source of truth), read through `src/lib/data.ts`:
  - `src/data/projects.json`: Hexagon, Damaru, Vastra, Ata
  - `src/data/hardware.json`: MOTION-X, Translead Medtech internship, CAD work
  - `src/data/site.json`: name, bio, spec rows, socials, email, resume, availability
- **Design system**: `src/styles/tokens.css` (drawing + render variable sets),
  `src/styles/global.css` (reset, drafting grid, type, dashed focus outlines, buttons).
- **SVG drawing components** (`src/components/drawing/`): `Balloon`, `DimensionLine`
  (horizontal/vertical, stretches without distorting), `LeaderLine`, `SectionLabel`.
- **Sheet chrome** (`src/components/sheet/`): fixed double-line `SheetFrame` with
  zone markers 1–6 / A–D and centring marks, `TitleBlock` (bottom-right on desktop,
  one-line strip on phones ≤720px), `SheetNav`.
- **Home page** (`src/components/home/`): `Hero` (empty viewport placeholder with
  `data-hero-viewport` for Wave 3), `BomTable`, `Hardware`, `About`, `Contact`.

## Decisions

1. **Section order and letters follow the page**: A–A Projects, B–B Hardware & Design,
   Detail C About, Detail D Contact. Hardware sits right after Projects because the
   brief calls it the differentiator.
2. **Part numbers** invented as `XX-00N` (HX-001, DM-002, VS-003, AT-004; hardware
   MX-101, TM-102, CD-103). Change freely in the JSON.
3. **TODO handling**: any value starting with `TODO` renders in amber mono text so
   gaps are obvious. TODO links are never turned into hrefs. The resume row only
   becomes a download link once `public/resume.pdf` actually exists (checked at build).
4. **BOM on phones** reflows into one card per row; explicit ARIA table roles keep
   screen-reader table semantics.
5. **Title block REV** = git short hash at build time (falls back to the build date).
6. **Grid background** is painted on a fixed `body::before` layer, not
   `background-attachment: fixed`, so scrolling never repaints it.
7. **Fonts**: only the Latin subsets, weights 400/600 (Sans) and 400/500/600 (Mono).
8. The title block has a reserved **VIEW** cell where the Wave 2 mode switch will go.
9. Render-mode tokens are defined and AA-checked now; you can preview them by setting
   `data-mode="render"` on `<html>` in devtools. The real toggle arrives in Wave 2.

## Contrast (WCAG AA, checked)

Drawing: ink 13.5:1, muted 8.2:1, accent 7.5:1, TODO amber 10.0:1.
Render: ink 13.4:1, muted 6.3:1, accent 5.8:1, TODO 4.8:1.

## Local machine note: Smart App Control

Windows Smart App Control on this PC blocks Astro's native compiler
(`astro.win32-x64-msvc.node`). Astro falls back to its WebAssembly build, which
is installed outside `package.json` so CI/Cloudflare are unaffected:

```
npm run fix:wasm
```

Re-run it after any `npm install` on this machine (npm prunes the extra package).
You'll see a harmless "WASI is an experimental feature" warning.

## Known issues / notes

- `npm audit` reports 4 moderate advisories in `svgo` (a build-time dependency of
  Astro). Nothing from it ships to visitors; revisit when Astro updates it.
- Hero viewport is intentionally empty until Wave 3.
- BOM rows, balloons and project names do not link anywhere yet (detail sheets are Wave 2).
- SEO meta is minimal (title, description, canonical); full SEO is Wave 5.

## Needed from Vismay

- Real copy for every `TODO` in the three JSON files (taglines, descriptions, stacks,
  statuses, links, bio, availability).
- Email address, LinkedIn, GitHub and Play Store developer URLs.
- `public/resume.pdf`, a portrait photo, and poster images for the projects/hardware.
- Confirm part shapes: Hexagon → hexnut, Damaru → drum, Vastra → gear, Ata → bearing
  (the last two were my guesses).
