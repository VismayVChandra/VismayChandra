# PROGRESS

| Wave | Scope | Status |
|---|---|---|
| 1 | Foundation and drawing sheet | ✅ Done (2026-12-13) |
| 2 | Project detail sheets + mode toggle | ✅ Done (2026-12-13) |
| 3 | Exploded assembly hero (3D) | ✅ Done (2026-12-13) |
| 4 | Signature interactions and polish | ✅ Done (2026-12-13) |
| 5 | SEO, performance and deploy | ✅ Done (2026-12-13), not deployed yet (see DEPLOY.md) |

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
  (extrude: hexnut, gear, plate, bracket; lathe: drum, shaft, pulley,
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

## Wave 4: what was built

- **Plotter intro** (`src/components/sheet/PlotterIntro.astro`): on the first page load of a
  session the grid, outer trim, inner border, zone ticks and title block are pen-drawn in SVG
  (stroke-dashoffset), then cross-fade to the real chrome. About 1.3 s. Any key, click, wheel
  or touch skips it. Never runs under reduced motion or without JS; a CSS failsafe reveals the
  chrome after 2.5 s if the script fails. Page content is never hidden.
- **Command palette** (`src/components/CommandPalette.astro`): Ctrl/⌘+K or the **JUMP** button
  in the header (the only way in on phones). Native modal `<dialog>` + ARIA combobox/listbox.
  Lists sections, all project sheets (searchable by name, part no., type, stack), hardware
  items, the view toggle, copy-email, LinkedIn, and the resume download once
  `public/resume.pdf` exists. ↑/↓, Enter (Ctrl/⌘+Enter opens in a new tab), Esc; focus returns
  to where it was, and same-page jumps move keyboard focus to the target section.
- **Crosshair cursor** (`src/components/sheet/SheetCursor.astro`): fine pointer + hover only. The
  crosshair is a native SVG CSS cursor per mode (zero lag); a mono readout shows X/Y in px from
  the inner border plus the frame zone (e.g. `B3`). Links/buttons keep the hand, fields the
  I-beam; the readout hides over fields and the palette.
- **`cad` easter egg** (`src/components/sheet/CadMode.astro`): typing c-a-d outside a field
  toggles full wireframe: every element becomes a thin outline, fills drop, images ghost, the
  grid gets denser, and the 3D hero turns off hidden-line removal so every edge shows. A badge
  and a screen-reader status announce it; `cad` again or Esc exits. Not persisted.
- **Polish**: sections below the fold slide in as they scroll into view (rule line draws,
  content settles 12 px; `SectionReveal.astro`); table rows and hardware cards get hover
  states; the title block REV is now a small rotated stamp that thumps down when the plotter
  intro finishes (its tooltip and screen-reader text add the build date).
- **Accessibility pass**: axe-core 4 run on home (drawing, render, palette open in both modes),
  a project sheet (both modes) and the 404: **0 violations** after fixes. Fixes: the logo link
  is now named by its visible text; render-mode TODO amber darkened to `#7a5000` (it was
  4.25:1 on the sunken panels); a global `[hidden]` rule. Tab order checked: skip link →
  header → JUMP → hero buttons → BOM rows → contact → view switch; hidden fallback / unexploded
  balloons are `visibility: hidden`, so they are not tab stops.
- Intro frame times at 1280×800: p50 6.9 ms, p95 7.2 ms, worst 8.3 ms (this machine).

## Wave 5: what was built

- **SEO** (`SheetLayout.astro`): canonical (clean URL), author, Open Graph (type, title,
  description, url, image 1200×630 + alt, locale) and Twitter `summary_large_image` on every
  page; `noindex` and no canonical on the 404. Exactly one `h1` per page (checked).
- **JSON-LD** (`src/lib/schema.ts`): home has `Person` (name, alternateName "Vismay Chandra" /
  "Vismay V Chandra", jobTitle, alumniOf UVCE, address, email, sameAs) + `WebSite`; each project
  sheet has `SoftwareApplication` + `BreadcrumbList`. Only real values are emitted: `sameAs`
  is just LinkedIn until the GitHub / Play Store URLs stop being TODO.
- **OG images** (`src/lib/og.ts`, `src/pages/og/[slug].png.ts`): built at build time as PNGs:
  `/og/home.png` (exploded assembly on its side + a big title block with your name) and one per
  project (the part's side elevation + a DETAIL title block: name, tagline, stack, sheet,
  status). Text is outlined with opentype.js from the Plex WOFF files and rasterised with
  resvg's WebAssembly build: no native binaries, no system fonts, same output on Cloudflare.
- **sitemap.xml / robots.txt** generated from the data (home + all project sheets).
- **Clean URLs**: `build.format: 'file'` + `trailingSlash: 'never'`, so pages are
  `/projects/<slug>` with no redirect on Cloudflare Pages, matching canonicals and the sitemap.
- **Perf fix**: the Wave 4 reveal script measured every section during load (forced layout);
  it now uses the IntersectionObserver's first callback. The plotter measures after the first
  paint; the cursor reads its CSS variable lazily. Home mobile TBT went 550 ms → 0–200 ms.
- **Deploy**: `public/_headers` (1-year immutable cache for `/_astro/*`, security headers),
  `.node-version` (24), `engines` in package.json, and `DEPLOY.md` (GitHub → Cloudflare Pages
  → domain → project subdomains → Search Console).

### Lighthouse (production build, served locally with brotli and clean URLs like Cloudflare)

| Page | Mode | Perf | A11y | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Home | Mobile | 100 | 100 | 100 | 100 | 1.1 s | 0 ms | 0.015 |
| Home | Desktop | 100 | 100 | 100 | 100 | 0.7 s | 20 ms | 0.001 |
| innselfpro | Mobile | 100 | 100 | 100 | 100 | 0.9 s | 90 ms | 0.001 |
| innselfpro | Desktop | 100 | 100 | 100 | 100 | 0.2 s | 0 ms | 0 |

Home mobile varied 97–100 across runs (before the fix: 86). Lighthouse 13, Chrome headless,
on this machine; real-network numbers will differ. Headless Chrome uses a software WebGL
renderer, so the capability gate keeps the 3D hero off in these runs: the scores cover the
page and the SVG fallback, not the lazy three.js chunk (which loads after `load`, on idle).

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
19. **Translead is shown as "Now" (Since May 2026)**: Vismay confirmed on 2026-12-14 that the internship is ongoing.
20. **Phone number from the resume is deliberately not on the site.** Email and
    LinkedIn are.
21. **Crosshair is a native CSS cursor**, not a DOM element chasing the mouse, so it can never
    lag; only the small coordinate readout is DOM.
22. **Plotter intro hides only the chrome**, never the content, so it cannot delay the largest
    paint. It plays once per browser-tab session (`sessionStorage` key `vvc-plotted`).
23. **Section reveals only touch sections that start below the fold**, so nothing visible at
    load ever blinks out.
24. **The palette has no CAD-mode entry**, to keep the easter egg an easter egg.
25. **Cloudflare Pages** (not Vercel), per the brief; static output, no adapter needed.
26. **OG images without satori/sharp**: hand-drawn SVG + opentype.js + resvg-wasm, because
    native image libraries are blocked on this PC and the images should match the site exactly.
    Unknown values print as "—" (e.g. Damaru's status), never a guess.
27. **No Content-Security-Policy yet**: the inline mode script and JSON-LD would need hashes;
    worth adding later with Cloudflare's header once the site is stable.

## Contrast (WCAG AA, checked)

Drawing: ink 13.5:1, muted 8.2:1, accent 7.5:1, TODO amber 10.0:1.
Render: ink 13.4:1, muted 6.3:1, accent 5.8:1, TODO 5.7:1 (5.1:1 on the sunken panels).
Lowest text pair across both modes and all three backgrounds: 5.07:1.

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
- Wave 4 checks were done with automated tools and scripted keyboard input, not with a real
  screen reader; reduced motion is handled in code but could not be emulated here.
- Keyboard users reach the 3D balloons only after scrolling the explode (before that they
  are hidden); the BOM right below has the same links.
- axe-core and Lighthouse were installed with `--no-save` just for audits; they are not
  project dependencies.
- Not deployed yet: no git remote exists. DEPLOY.md has the steps; pushing and creating the
  Cloudflare account are yours to do.

## Needed from Vismay

Settled: innselfpro is the same app as the resume's InnSelf, so its page carries the
Flutter + Supabase stack, the bidding workflow, "Live on Google Play", FKCCI Inno Manthan
and the MARVEL Level 3 project.

Filled 2026-12-13 from Vismay's answers: GitHub + Play developer page, availability, bio,
all project GitHub repos, live URLs (Hexagon, vastr, Swell), innselfpro Play Store, stacks for
jokercad / MahaCode / Damaru / Busgo / sugam / vastr, statuses, AATAA's description, WhyQ
details (still hidden). Every URL was checked to load publicly before adding it. The Play
developer page URL was read from the innselfpro listing. Hexagon is not on Play yet (404).
AATAA's part is now `plate` so it doesn't repeat Swell's gear.

Filled again 2026-12-13 from the per-project reports (each project's own chat read its repo):
verified stacks, statuses, highlights and live links for every project, Damaru / sugam / AATAA
live URLs, and 31 screenshots. Screenshots are optimised to WebP by
`node scripts/optimize-images.mjs` (raw PNGs go in `incoming/<project>/`, which git ignores)
and shown on each detail sheet as View A (cover), View B, View C; phone apps side by side.
Held back on purpose: Swell's landing shot (its "200k+ decks weekly" is in-app marketing copy,
not a real figure). MahaCode's shots carry an "illustration" caption (scripted sample run).
WhyQ and PauseResume are now shown (Vismay's call, 2026-12-13): 12 projects, 13 sheets.
PauseResume's screenshots carry a caption: the student mode they show is not deployed yet.

Photos and resume added (2026-12-14): portrait (`public/me.webp`), MOTION-X (prototype, SOLIDWORKS
model, concept render), hydraulic cylinder (Fusion 360 assembly) and CanSat (touchdown, team
photo, descent). Hardware cards now show View B/C thumbnails and a caption. `public/resume.pdf`
is exported from Vismay’s .docx with the phone number removed (kept off the site on purpose).
To update it: open the .docx in Word, delete the number, Save As PDF over `public/resume.pdf`.
Re-exported 2026-12-16 with the Translead dates changed to "Since May 2026" (PDF only: the .docx
still says May–Jul 2026).
Photos are re-encoded through System.Drawing, which also strips EXIF/GPS.

Workshops and certificates (2026-12-15): new home section **C–C Workshops** (`src/data/workshops.json`,
`src/components/home/Workshops.astro`), so About is now Detail D and Contact Detail E. New last sheet
**/certificates** (sheet 14 of 14, `src/data/certificates.json`, `src/pages/certificates.astro`): one
table per group (awards, training, workshops conducted). Empty columns are hidden; a certificate gets a
thumbnail once `image` names a file in `public/certificates/`. Linked from nav, About, the Workshops
intro, Ctrl K and the sitemap. Images: `incoming/certificates/<id>.png` → `public/certificates/<id>.webp`
(same for `workshops/`) via `node scripts/optimize-images.mjs`.

Repositioned 2026-12-16 (Vismay's call): the site targets mechanical / product design roles. Role is
"Mechanical & Product Design Engineer"; home order is A Design work (hardware), B Workshops & talks,
C Software side projects, D About, E Contact. The software projects were vibe-coded, and the site says
so: the section intro and a "How it was built" note on every project sheet (`site.softwareNote`).
The stack column is off the home table (still on each sheet). Hero shows an Award line
(`site.proof`) and availability; About has a Skills block (`site.skills`). Still open: the hero 3D
assembly is built from the featured software projects; moving it to the hardware needs hardware
detail sheets first (each part links to a sheet).

Hardware detail sheets (2026-12-16): `/hardware/<slug>`, sheets 2–5 (software is now 6–17, the
certificate register 18 of 18). Project and hardware sheets share `src/components/DetailSheet.astro`.
Optional `calcs`, `iterations` and `drawings` arrays in hardware.json each add a section to the
sheet (drawings are files under `public/`, e.g. PDFs). None are filled yet: waiting on Vismay's
calculations, drawing sheets and iteration photos for MOTION-X and the hydraulic cylinder.

Remaining TODOs:

- **Certificates**: 13 scans added 2026-12-15 (register numbers and signatures painted out, rotated upright). AAKRUTI added later the same day; SFIC issues no certificate (noted on the row). The “Fellow of MARVEL” (InnSelf) certificate is Level 3: confirmed by Vismay.
- **Workshops**: ABCD and CERN filled from LinkedIn (2026-12-15) with photo collages. Fusion 360 summary added. Still open:
  Fusion 360 photos and attendees, slides links (ABCD ~60, CERN ~50 attendees added)
- **Better screenshots (optional)**: Busgo (only a login screen), Damaru (a generated brief),
  innselfpro (current UI), Swell (a third screen)
- **jokercad**: live at https://jokercad-innself.vercel.app (public, linked 2026-12-16)
- **Hexagon**: Play Store URL once it is published
- **MOTION-X**: Google Drive folder (pitch deck, videos, renders) linked 2026-12-15
- **Translead**: 2 product photos added 2026-12-15 (shared with permission); SOLIDWORKS (confirmed)
- **Hydraulic cylinder**: Fusion 360 confirmed by Vismay (2026-12-15)
- Confirm part shapes are as you want (from PROJECTS.md) and which 6 are featured.
- Media goes in `public/projects/<slug>/` (e.g. `poster.webp`, `demo.mp4`), then set
  `media.poster` / `media.video`. Keep demo videos short (≤10 s), muted, ~720p, < 2 MB.
