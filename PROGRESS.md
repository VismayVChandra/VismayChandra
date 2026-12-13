# PROGRESS

| Wave | Scope | Status |
|---|---|---|
| 1 | Foundation and drawing sheet | ✅ Done (2026-12-13) |
| 2 | Project detail sheets + mode toggle | ✅ Done (2026-12-13) |
| 3 | Exploded assembly hero (3D) | ⏳ Not started |
| 4 | Signature interactions and polish | ⏳ Not started |
| 5 | SEO, performance and deploy | ⏳ Not started |

---

## Wave 1: what was built

- **Astro 7 + TypeScript (strict)**, static output.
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

## Wave 2: what was built

- **Detail sheets** at `/projects/<slug>` (`src/pages/projects/[slug].astro`):
  `DETAIL <partNo> · SCALE 2:1 · SHEET n OF N` header, large preview frame,
  numbered notes (Problem / What I built / Summary), spec table (part no., item,
  type, status, one row per stack item), links, a big **LAUNCH ↗** button, and
  prev/next "SEE SHEET n" cards. Plus a `404` "Sheet not found" page.
- **Media** (`src/components/Media.astro`, used everywhere):
  - poster → `<img loading="lazy">` (eager + high priority for the detail-page preview);
  - video → `<video preload="none" muted loop playsinline>` that plays only while ≥40%
    in view, with a Pause/Play button; without JS it keeps native controls;
    under reduced motion or Save-Data it never autoplays;
  - paths missing from `public/` are ignored, so the JSON can name files before they exist;
  - in drawing mode, home-page images get a blueprint tint (full colour on hover).
- **BOM rows link to their sheets**: the whole row is clickable (stretched link on the
  name), the LINK cell stays separately clickable, and keyboard focus outlines the row.
- **Mode switch** in the title block's VIEW cell (also in the phone strip):
  `role="switch"`, stored in `localStorage` key `vvc-mode` (wrapped in try/catch).
  First visit follows `prefers-color-scheme` (light → render) and keeps following live
  system changes until the visitor picks. An inline `<head>` script applies the mode
  before first paint (no flash) and sets `theme-color`. Every change fires a
  `vvc:mode` DOM event for the Wave 3 scene to listen to.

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
8. **Sheet numbering** (Wave 2): home = sheet 1; project k (by `order`) = sheet k+1;
   total = projects + 1. Prev of the first and next of the last go to sheet 1 (Assembly).
9. **New optional project fields** `problem` and `built` (fall back to `description`).
   If `description` differs from both, it shows as a third "Summary" note.
10. **LAUNCH** uses the first of live → Play Store → GitHub. With no link it shows a
    dashed "LAUNCH: NOT LIVE YET" box instead of a dead button.
11. **Mode cross-fade** is a 0.35 s CSS colour transition, not the View Transitions API.
    In testing the API could freeze mid-swap in a background tab; the CSS route can
    never block the switch. Skipped under reduced motion.
12. **Hardware items stay on the home page**: the brief only routes `/projects/<slug>`.
13. **Client JS** is inlined by Astro (about 3 KB per page: mode switch + media); no
    external JS files are shipped yet.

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
- Hero viewport is intentionally empty until Wave 3 (3D balloons come with it).
- Video playback was tested with a clip recorded in the browser; no real project
  video exists yet.
- SEO meta is minimal (title, description, canonical); full SEO is Wave 5.

## Needed from Vismay

- Real copy for every `TODO` in the three JSON files (taglines, descriptions,
  problem/built notes, stacks, statuses, links, bio, availability).
- Email address, LinkedIn, GitHub and Play Store developer URLs.
- `public/resume.pdf` and a portrait photo.
- Project media in `public/projects/<slug>/` (e.g. `poster.webp`, `demo.mp4`), then set
  `media.poster` / `media.video`. Keep demo videos short (≤10 s), muted, ~720p, under ~2 MB.
- Confirm part shapes: Hexagon → hexnut, Damaru → drum, Vastra → gear, Ata → bearing
  (the last two were my guesses).
