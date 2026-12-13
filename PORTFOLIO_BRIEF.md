# vismaychandra.com — Portfolio Build Brief

> Put this file in the root of an empty project folder and keep it there.
> Claude Code should read it at the start of every wave.

---

## 1. Who this is for

**Owner:** Vismay V Chandra, 3rd-year Mechanical Engineering student at UVCE, Bengaluru.
Product design intern at Translead Medtech (IISc-incubated). He also builds and ships software (web apps and Play Store apps).

**Goal:** When a recruiter Googles "Vismay Chandra" and opens this site, their reaction is *"this person thinks like an engineer AND ships like a developer."*
The site should be memorable, interactive and clean, and it must never be slow or confusing.

**Hard constraints**
- Zero running costs: fully static, no database, no paid APIs, no AI calls.
- Free hosting (Cloudflare Pages or Vercel).
- Lighthouse score of 90+ on Performance, Accessibility, Best Practices and SEO.
- Works properly on phones, not just "doesn't break".
- Respects `prefers-reduced-motion`.

---

## 2. The concept: "The Assembly Drawing"

The entire site is a **living engineering drawing sheet**. Its hero is an **exploded assembly**: every part of the assembly is one of Vismay's projects.

### Visual language: drawing mode (default)
- Deep blueprint-blue background (`#0B2545`-ish) with a faint grid (major plus minor lines), like drafting paper.
- All linework is thin, off-white/cyan strokes (`#E8F1FF`, accent `#5BC0EB`).
- Fonts: **IBM Plex Mono** for labels, part numbers and dimensions, and **IBM Plex Sans** for body text. Self-host them via Fontsource.
- A **title block** sits fixed in the bottom-right corner, like a real drawing sheet:
  `DRAWN BY: VISMAY V CHANDRA · TITLE: PORTFOLIO ASSEMBLY · SHEET 1 OF 1 · SCALE 1:1 · REV: <git short hash or date>`
- A **border frame** with zone markers (A–D down the side, 1–6 along the top) frames the viewport.
- Headings look like drawing labels, e.g. `SECTION A–A: PROJECTS` and `DETAIL B: ABOUT`.
- Dimension lines, leader lines and balloon callouts (numbered circles) are the main UI decorations.

### Visual language: render mode (toggle)
- A switch in the title block flips the sheet into a "rendered" look: a light warm-grey background, solid shaded parts, real colours and project screenshots.
- Same layout and content; only the "material" changes. The switch should feel like changing a CAD viewport from wireframe to shaded.

### The hero: exploded assembly
- A Three.js scene shows a compact mechanical assembly (a stack of components on a central shaft), drawn with **edge lines only** (`EdgesGeometry` + `LineSegments`) so it looks like a technical drawing. Use no heavy imported models and build all geometry procedurally.
- **On scroll**, the assembly explodes along its axis. Parts separate, rotate slightly and spread out, and dashed centre lines and **balloon callouts** (`1`, `2`, `3`…) appear next to each part with leader lines.
- **Each part = one project.** Its shape comes from the project data (see the part library below). Example: Hexagon is a hex nut, and Damaru is an hourglass drum shape made with `LatheGeometry`.
- Hovering a part highlights its edges in the accent colour and shows a small callout card with the part number, project name, one-line tagline and stack.
- Clicking a part (or its balloon) flies the camera toward it and opens that project's detail sheet.
- Below the hero sits a **Bill of Materials (BOM) table**, the classic drawing table listing ITEM NO. | PART NO. | NAME | DESCRIPTION | STACK | STATUS | LINK. It is the accessible, fast, no-3D way to browse everything. Hovering a row highlights the matching part in the 3D view.

### Part library (procedural shapes)
`hexnut`, `gear` (spur gear with N teeth), `drum` (lathe hourglass), `bearing` (two rings plus balls), `spring` (helix tube), `plate` (rounded plate with holes), `shaft` (stepped cylinder), `pulley`, `washer`, `bracket`.
Each project picks one in its data entry. Default to `gear` if none is set.

### Project detail sheets
- Route: `/projects/<slug>`
- Styled as a **detail drawing**: `DETAIL HX-001 · SCALE 2:1`
- Contents: a large looping preview video or screenshot inside a drawing frame, the problem it solves, what Vismay built, the stack shown as a small "spec table", links (Live site · Play Store · GitHub) and a big **LAUNCH ↗** button.
- Previous and next part navigation, styled as "SEE SHEET 2 / SHEET 4".

### Other sections
- **About**: a short bio laid out like a part specification (`MATERIAL: Mechanical Engineer`, `TOLERANCE: ±0 excuses`, keeping the humour light). Include a photo slot.
- **Hardware & Design**: a separate sheet for physical work (MOTION-X rehab device, Translead Medtech internship work, CAD). This is the differentiator, so give it equal weight.
- **Contact**: email, LinkedIn, GitHub, Play Store developer page and a resume PDF download, styled as a revision table or stamp box.

### Signature interactions (Wave 4)
- **Plotter intro**: on first load, the grid, border and title block "draw in" via SVG stroke-dashoffset, as if a pen plotter is drawing the sheet. Keep it under 1.5 s and skippable, and show it only once per session.
- **Command palette** (`Ctrl/⌘ + K`): jump to any project or section, toggle render mode, or download the resume.
- **Cursor**: a small crosshair cursor with live X/Y coordinates in mono text, desktop only.
- **Easter egg**: typing `cad` anywhere toggles a full-wireframe mode that also turns DOM elements into outlines.

---

## 3. Tech stack

- **Astro** (static output) with TypeScript.
- **Three.js** for the hero, loaded only on the home page and lazily after first paint.
- **GSAP + ScrollTrigger** for scroll-driven explode timing.
- Plain CSS with custom properties for theming (drawing and render modes are just two variable sets). No Tailwind needed.
- Fonts via `@fontsource/ibm-plex-mono` and `@fontsource/ibm-plex-sans`.
- No backend.

### Data: single source of truth
All projects live in `src/data/projects.json`. Adding a project must require **only** a new entry there (plus optional media in `public/projects/<slug>/`).

```json
{
  "slug": "hexagon",
  "partNo": "HX-001",
  "name": "Hexagon",
  "tagline": "One-line description",
  "description": "2–4 sentences: problem, what I built, outcome.",
  "type": ["web"],
  "stack": ["React", "..."],
  "status": "Live",
  "links": {
    "live": "https://hexagon.vismaychandra.com",
    "playStore": "",
    "github": ""
  },
  "part": "hexnut",
  "media": { "poster": "/projects/hexagon/poster.webp", "video": "/projects/hexagon/demo.mp4" },
  "featured": true,
  "order": 1
}
```

A separate `src/data/hardware.json` with the same idea covers physical projects.
`src/data/site.json` holds name, bio, socials, email and the resume path.

---

## 4. Performance, accessibility and fallbacks (non-negotiable)

- The 3D hero is progressive enhancement: the page must be fully usable with JS off (the BOM table and detail pages work without it).
- **On mobile, low-power devices or with `prefers-reduced-motion`**, replace the WebGL hero with a pre-drawn **SVG exploded view** (static, or with a simple CSS stagger). Choose it by capability detection, not user-agent sniffing.
- Cap the device pixel ratio at 2, pause the render loop when the hero is off-screen, and dispose geometries properly.
- Every interactive part is keyboard reachable, with visible focus styles (use dashed accent outlines, which also look like the drawing style).
- Colour contrast passes WCAG AA in both modes.
- Lazy-load preview videos (`preload="none"`, poster image, play on hover or in view).

---

## 5. SEO (so Google shows this for "Vismay Chandra")

- Title: `Vismay V Chandra: Mechanical Engineer & Developer`
- Meta description, canonical URL and Open Graph/Twitter tags, plus an auto-generated OG image styled like a drawing title block.
- JSON-LD `Person` schema with `name`, `alternateName` (Vismay Chandra, Vismay V Chandra), `jobTitle`, `alumniOf` (UVCE) and `sameAs` (LinkedIn, GitHub, Play Store).
- `CreativeWork`/`SoftwareApplication` schema on each project page.
- `sitemap.xml`, `robots.txt` and real semantic HTML (one `h1` per page).

---

## 6. How to work: in waves

**Rules for Claude Code:**
1. Do **only** the wave you are asked to do. Do not start the next one.
2. At the start of a wave, re-read this file and briefly state your plan.
3. At the end of a wave: run the build, fix all errors, start the dev server, and give a short summary listing what was done, how to see it, anything you need from Vismay, and known issues.
4. Then **stop and wait**.
5. Keep commits small and descriptive (one commit per meaningful step).
6. Keep a `PROGRESS.md` updated with wave status and decisions made.
7. If something in this brief is unclear or would hurt performance, say so and propose an alternative instead of guessing.

### Wave 1: Foundation and drawing sheet
- Scaffold the Astro + TS project and the folder structure, then add `projects.json`, `hardware.json` and `site.json` with placeholder data for Hexagon, Damaru, Vastra and Ata (mark unknown fields clearly as `TODO`).
- Build the design system: CSS variables for both modes, the blueprint grid background, the border frame with zone markers, the title block, typography, and reusable `Balloon`, `DimensionLine`, `LeaderLine` and `SectionLabel` components (SVG).
- Build the static home page layout with an empty hero placeholder, the BOM table rendered from `projects.json`, About, Hardware and Contact.
- The layout must be fully responsive. On mobile the title block collapses into a compact footer strip.
- **Done when:** the site looks like a real drawing sheet on desktop and phone, with all content driven by the JSON files.

### Wave 2: Project detail sheets
- Generate `/projects/[slug]` pages from the JSON, with the detail-drawing layout, spec table, links, LAUNCH button and prev/next sheet navigation.
- Add lazy-loaded media handling with poster-image fallbacks.
- Make the BOM rows and balloons link to their sheets.
- Add the drawing/render mode toggle, persisted in `localStorage` (wrapped in try/catch) and respecting the system colour scheme on first visit.
- **Done when:** every project has a working detail page and the mode toggle works everywhere.

### Wave 3: Exploded assembly hero (3D)
- Build a procedural part library (section 2) that outputs edge-line meshes in the drawing style, plus shaded meshes for render mode.
- Assemble the parts on a central shaft in `order`, and add a slow idle rotation.
- Drive the explode with ScrollTrigger: parts separate along the axis and dashed centre lines and balloons fade in. The hero should be pinned while exploding, and the explode should be reversible on scroll-up.
- Add raycast hover (highlight plus a callout card), click-to-focus (camera move, then navigate to the detail sheet), and two-way hover sync between the BOM table and the 3D parts.
- Add the SVG exploded-view fallback for mobile and reduced motion.
- **Done when:** the hero is smooth at 60 fps on a mid-range laptop, loads lazily, and the fallback works.

### Wave 4: Signature interactions and polish
- Plotter intro animation (once per session, skippable).
- Command palette (`Ctrl/⌘+K`), fully keyboard accessible.
- Crosshair cursor with coordinates (desktop only) and the `cad` easter egg.
- Micro-interactions: hover states, section transitions and the "REV" stamp in the title block.
- An accessibility pass covering focus order, ARIA on custom controls and contrast in both modes.
- **Done when:** it feels finished and nothing feels gimmicky or laggy.

### Wave 5: SEO, performance and deploy
- Everything in section 5, including an auto-generated OG image.
- Run Lighthouse on home and one project page, fix anything below 90, and report the scores.
- Set up deployment config for Cloudflare Pages (or Vercel).
- Write `DEPLOY.md` with step-by-step instructions for connecting `vismaychandra.com`, adding a subdomain per project (CNAME records for `hexagon.vismaychandra.com` and the others), and submitting the sitemap in Google Search Console.
- **Done when:** the site is deployable in one push and `DEPLOY.md` is clear enough for a first-timer.

---

## 7. Messages to paste into Claude Code, one per wave

**Wave 1**
> Read PORTFOLIO_BRIEF.md fully. Then do **Wave 1 only**, following the wave rules in section 6. Stop when Wave 1 is done and report back.

**Wave 2**
> Re-read PORTFOLIO_BRIEF.md and PROGRESS.md. Do **Wave 2 only**. Stop and report when done.

**Wave 3**
> Re-read PORTFOLIO_BRIEF.md and PROGRESS.md. Do **Wave 3 only**. Before coding, show me a short plan for the part library and the explode timeline. Then build it, test performance, and report.

**Wave 4**
> Re-read PORTFOLIO_BRIEF.md and PROGRESS.md. Do **Wave 4 only**. Stop and report when done.

**Wave 5**
> Re-read PORTFOLIO_BRIEF.md and PROGRESS.md. Do **Wave 5 only**. Report Lighthouse scores and walk me through DEPLOY.md.

**Between waves (feedback)**
> Before moving on, fix these: <your notes>. Don't start the next wave.
