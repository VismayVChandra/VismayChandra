# PROGRESS

| Wave | Scope | Status |
|---|---|---|
| 1 | Foundation and drawing sheet | ✅ Done (2026-12-13) |
| 2 | Project detail sheets + mode toggle | ✅ Done (2026-12-13) |
| 3 | Exploded assembly hero (3D) | ✅ Done (2026-12-13) |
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

## Wave 3: what was built

- **Part library** (`src/hero/parts3d.ts`): all ten kinds built procedurally
  (extrude: hexnut, gear, plate, washer-less shapes, bracket; lathe: drum, shaft, pulley,
  washer, bearing rings; tube: spring; icosahedron balls). Shared dimensions live in
  `src/hero/partSpecs.ts`, so the 3D scene and the SVG fallback always match.
- **Scene** (`src/hero/scene.ts`): orthographic camera at a 28° dimetric angle;
  fat edge lines (crisp ~1.25 px at any DPR); invisible depth occluders give real
  hidden-line removal; an inverted-hull pass draws silhouettes of curved surfaces.
  Render mode swaps occluders for shaded metal materials.
- **Explode**: hero pinned with ScrollTrigger (`center center` → +120% of viewport,
  scrub 0.6, reversible). 0–0.1 assembled, 0.1–0.7 parts slide apart outer-first and
  turn ±15°, 0.4–0.85 dashed centre line + balloons + leaders fade in; the camera
  frustum eases out to fit. Slow idle spin (slows almost to a stop while hovering).
- **Interaction**: raycast hover → accent edges + callout card (part no., name,
  tagline, stack); click (canvas or balloon) → camera zoom → navigate to the sheet;
  modifier-click on a balloon opens normally. Balloons are real links (keyboard
  reachable). Two-way hover sync with the BOM via `src/hero/sync.ts`.
- **Fallback** (`HeroFallback.astro`): build-time SVG side-elevation exploded view
  with hidden lines, centre line, balloons and part numbers, linked to sheets, with
  a CSS stagger. It is the default content; the WebGL canvas fades in over it.
- **Loading** (`src/hero/capability.ts`): WebGL only with a fine pointer, width ≥ 900 px,
  no reduced motion, no Save-Data, ≥ 4 cores / ≥ 4 GB where reported, a working
  context and no software rasteriser. Then the chunk loads after `load` on idle.
  DPR capped at 2; render loop paused off-screen / tab hidden; full dispose on
  `pagehide` or when the media query stops matching (falls back to SVG live).

### Wave 3 performance (measured)

- 1440×900, DPR 1.25, scroll-scrubbing the explode: **143 fps average, p95 frame
  7.4 ms, worst 14 ms** (well under the 16.7 ms budget for 60 fps).
  Measured on this machine (16 cores, high-refresh display), **not** on a real
  mid-range laptop; 7 ms frames leave ~2× headroom.
- Phone (375 px): no WebGL, no three.js download; SVG only.
- Bundle: page script 2 KB gzip; lazy hero chunk (three.js + GSAP) **198 KB gzip**.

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
13. **Client JS**: about 3 KB per page inline; the home page adds a 2 KB hero loader.
14. **Hero = featured projects only** (6 of 10). With all 10 the exploded stack gets too
    tall to read. Balloons keep their BOM item numbers. Toggle with `featured` in the JSON.
15. **Camera at 28°** instead of true isometric 35.26°: at isometric the Damaru's top
    head hid its waist completely. Damaru waist widened to 0.5 × head radius.
16. **Data from PROJECTS.md + resume** (2026-12-13): nothing invented. "Planned"
    subdomains are stored as `TODO: planned https://…` and are not shown as links
    until they're live. WhyQ is in the data with `"hidden": true`.
17. **Engineering highlights** render as an "Inspection report" (QC-01…) table on each
    detail sheet, as PROJECTS.md asks. Notes show "Overview" from `description` unless
    `problem` / `built` are given.
18. **Hardware**: MOTION-X, Translead internship, hydraulic cylinder and CanSat
    (the last two from the resume). Part numbers TM-H02, HC-H03 and CS-H04 are mine.
    The robotic-arm repair and Robo Rush results went into About → Notes, not cards.
19. **Translead is shown as "Recent" (May–Jul 2026)**, not "Now".
20. **Phone number from the resume is deliberately not on the site.** Email and
    LinkedIn are.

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
- Hero chunk is 198 KB gzip. It never blocks first paint, but check desktop Lighthouse
  TBT in Wave 5; if needed, trim three.js imports or delay the load until the hero is
  interacted with or scrolled.
- Reduced-motion and low-power paths were verified by logic and on a phone-sized
  viewport, not with an emulated `prefers-reduced-motion` (the test browser can't toggle it).
- After a camera "fly" the page navigates; on back/forward-cache restore the camera resets.
- Video playback was tested with a clip recorded in the browser; no real project
  video exists yet.
- SEO meta is minimal (title, description, canonical); full SEO is Wave 5.

## Needed from Vismay

**Open question:** your resume describes **InnSelf** (Flutter + Supabase, live on Google
Play, quotation/bidding workflow, FKCCI Inno Manthan finalist, MARVEL Level 3 project),
but PROJECTS.md says InnSelf is archived and superseded by **innselfpro**. Is innselfpro
the same app (so those facts and the Flutter/Supabase stack apply to it)?

Remaining TODOs in the data (fields still marked `TODO` or empty):

- **jokercad**: rest of stack, status, live URL, GitHub, media
- **Hexagon**: live URL, Play Store URL, GitHub, media
- **innselfpro**: stack, status, Play Store URL, GitHub, media
- **MahaCode**: stack, GitHub, media
- **Damaru**: frontend stack, status, live URL, GitHub, media
- **Busgo**: stack, status, links, GitHub, media
- **sugam**: stack, demo URL, GitHub, media
- **vastr**: rest of stack, status, live URL, GitHub, media
- **Swell (omicron)**: live demo URL, GitHub, media
- **AATAA**: live URL, one line on what the game is, media
- **WhyQ** (hidden): part no., description, stack
- **MOTION-X**: GitHub, photos / CAD renders
- **Translead**: media (only what you may share)
- **Hydraulic cylinder**: your role (solo or team?), media
- **CanSat**: your role and contribution, tools, media
- **site**: availability line, GitHub URL, Play Store developer URL,
  `public/resume.pdf`, `public/me.webp` (photo)
- **Bio**: currently adapted from the resume summary; rewrite in your own voice if you like.
- Confirm part shapes are as you want (from PROJECTS.md) and which 6 are featured.
- Media goes in `public/projects/<slug>/` (e.g. `poster.webp`, `demo.mp4`), then set
  `media.poster` / `media.video`. Keep demo videos short (≤10 s), muted, ~720p, < 2 MB.
