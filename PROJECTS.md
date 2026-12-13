# Projects — vismaychandra.com

> Source data for the portfolio. Put this file in the project root next to `PORTFOLIO_BRIEF.md`.
> Claude Code: convert this into `src/data/projects.json`, `src/data/hardware.json` and `src/data/site.json` using the schema in PORTFOLIO_BRIEF.md section 3.
> Anything marked `TODO` is unknown. Keep it as a visible placeholder and **do not invent details** (especially links, stacks and user numbers). List every remaining TODO in your end-of-wave report so Vismay can fill it in.
> Use `Engineering highlights` on each detail sheet as a small "QC report" / inspection table. Recruiters care about tests, CI and security, so show them.

---

## Overview (BOM order)

| Item | Part No. | Project | One-liner | Part shape | Featured |
|---|---|---|---|---|---|
| 1 | JC-001 | jokercad | Text-to-CAD: describe a part, get a CAD model | `bracket` | Yes (hero part) |
| 2 | HX-002 | Hexagon | Study-companion app with a honeycomb personality | `hexnut` | Yes |
| 3 | IS-003 | innselfpro | Home-services marketplace app | `spring` | Yes |
| 4 | MC-004 | MahaCode | Local AI coding agent that runs on your machine | `shaft` | Yes |
| 5 | DM-005 | Damaru | Platform for running clubs and hackathons | `drum` | Yes |
| 6 | BG-006 | Busgo | School bus / van tracking for parents and schools | `bearing` | Yes |
| 7 | SG-007 | sugam | Accessibility layer for bank and government services | `washer` | No |
| 8 | VS-008 | vastr | Digital wardrobe app | `pulley` | No |
| 9 | SW-009 | Swell (omicron) | AI presentation / deck maker | `gear` | No |
| 10 | AT-010 | AATAA | Offline game PWA | `gear` | No |

**Not on the site (archived):** Ai Resume Builder, innself (old, superseded by innselfpro).
**Optional, hidden by default:** WhyQ (quick-commerce price comparison; runs on mock data only). Add it with `"hidden": true` so it can be switched on later.

---

## Software projects

### 1. jokercad (JC-001), hero project
- **Type:** Web app (AI tool)
- **Tagline:** Describe a part in words and get a working CAD model back.
- **Description:** jokercad turns a text description into a CAD model. Each build runs AI generation with automatic repair attempts (up to 3) and vision-based checks of the result, and code runs in a sandbox. Built for makers, engineers and 3D-printing users. It's the clearest proof of the "mechanical engineer who ships software" story, so make it the first, most prominent part in the assembly.
- **Stack:** Gemini API, sandboxed code execution, TODO (rest of stack)
- **Engineering highlights:** 18 test files plus an eval suite; sandboxed execution; self-repair loop with vision checks
- **Status:** TODO (e.g. Beta)
- **Links:** live TODO (planned https://jokercad.vismaychandra.com) · GitHub TODO
- **Media:** TODO (demo video of a prompt turning into a part is ideal)

### 2. Hexagon (HX-002)
- **Type:** Web app (PWA), with an Android (Play Store) wrapper built
- **Tagline:** A study companion with a honeycomb / bee personality.
- **Description:** Hexagon is a study-companion Progressive Web App built around a honeycomb and bee motif. It's going through a full UI/UX redesign with three selectable visual themes, starting with "Honey Pop".
- **Stack:** React, plain CSS, PWA, Supabase (Postgres with row-level security), CI
- **Engineering highlights:** 43 test files; CI pipeline; row-level security on all 15 database tables; Play Store wrapper built
- **Status:** In development (redesign in progress; Play Store launch coming)
- **Links:** live TODO (planned https://hexagon.vismaychandra.com) · Play Store TODO · GitHub TODO
- **Media:** TODO

### 3. innselfpro (IS-003)
- **Type:** Mobile app (Android)
- **Tagline:** Book trusted local technicians and home services.
- **Description:** A home-services marketplace app connecting customers with technicians, with in-app payments and push notifications.
- **Stack:** TODO, payments integration, push notifications
- **Engineering highlights:** Payments flow; push notifications
- **Status:** TODO
- **Links:** Play Store TODO · GitHub TODO
- **Media:** TODO

### 4. MahaCode (MC-004)
- **Type:** Developer tool (runs locally)
- **Tagline:** A free AI coding agent that runs entirely on your own machine.
- **Description:** MahaCode is a local coding agent, currently at v0.2. It's free by design and runs locally, with no cloud costs.
- **Stack:** TODO
- **Engineering highlights:** 5 test files plus benchmark and stress tests
- **Status:** v0.2
- **Links:** GitHub TODO
- **Media:** TODO (terminal recording works well)

### 5. Damaru (DM-005)
- **Type:** Web app
- **Tagline:** Run your club and its hackathons from one place.
- **Description:** A platform built for running a college club and its hackathons and events. About 20k lines of code.
- **Stack:** Supabase (Postgres with row-level security), TODO (frontend)
- **Engineering highlights:** About 20k lines; row-level security on all 20 tables
- **Status:** TODO (in use by the club?)
- **Links:** live TODO (planned https://damaru.vismaychandra.com) · GitHub TODO
- **Media:** TODO

### 6. Busgo (BG-006)
- **Type:** Mobile app (Android, iOS planned)
- **Tagline:** Live school bus and van tracking for parents and schools.
- **Description:** Busgo lets parents and schools track school buses and vans in real time. Designed for schools and van operators.
- **Stack:** Supabase (Postgres with row-level security), TODO
- **Engineering highlights:** 20-table data model with row-level security; strong documentation
- **Status:** TODO (e.g. prototype / pilot-ready)
- **Links:** TODO
- **Media:** TODO

### 7. sugam (SG-007)
- **Type:** Web app (hackathon project)
- **Tagline:** Making bank and government services accessible to everyone.
- **Description:** A hackathon-built accessibility layer for banking and government portals, demonstrated with mock portals and backed by strong pitch documents.
- **Stack:** TODO
- **Engineering highlights:** Full pitch documentation; working demo with mock portals
- **Status:** Hackathon demo
- **Links:** demo TODO · GitHub TODO
- **Media:** TODO

### 8. vastr (VS-008)
- **Type:** Web app
- **Tagline:** Your whole wardrobe, catalogued and styled.
- **Description:** A digital wardrobe app for cataloguing clothes and getting AI help with outfits. About 13k lines of code.
- **Stack:** Gemini API, Supabase (Postgres with row-level security), TODO
- **Engineering highlights:** About 13k lines; row-level security on all 7 tables
- **Status:** TODO
- **Links:** live TODO (planned https://vastr.vismaychandra.com) · GitHub TODO
- **Media:** TODO

### 9. Swell (omicron) (SW-009)
- **Type:** Web app
- **Tagline:** Generate presentation decks with AI.
- **Description:** An AI deck maker, built as a single self-contained page, with a live demo.
- **Stack:** HTML/CSS/JS (single file), Gemini API
- **Engineering highlights:** Live demo; ships as one self-contained page
- **Status:** Live demo
- **Links:** live demo TODO · GitHub TODO
- **Media:** TODO

### 10. AATAA (AT-010)
- **Type:** Web app (offline PWA)
- **Tagline:** A finished, fully offline game you can install on your phone.
- **Description:** A complete static PWA that works fully offline, with no backend. TODO: one line on what the game is.
- **Stack:** HTML/CSS/JS, PWA (offline)
- **Engineering highlights:** Finished and shipped; zero backend, zero running cost
- **Status:** Complete
- **Links:** live TODO (planned https://aataa.vismaychandra.com)
- **Media:** TODO

### Hidden: WhyQ
- **Type:** Web app (prototype)
- **Tagline:** Compare prices across quick-commerce apps.
- **Status:** Prototype (mock data). Set `"hidden": true`.

---

## Hardware & design projects

### MOTION-X (MX-H01)
- **Type:** Hardware product: motor-assisted lower-limb rehabilitation device
- **Role:** Team lead, Team BHAIRAVA
- **Team:** Sudhanv R. K., S. S. Harshit, Vishwajeeth N. H.
- **Mentor:** Dr. C. K. Umesh
- **Description:** A motor-assisted lower-limb rehab device. The prototype uses 3D-printed parts with carbon-fibre rod shafts for load. Electronics: motor + ESC + ESP32 + IR receiver, controlled by an IR remote (0 = stop, 1/2/3 = speed levels). Positive feedback from doctors and entrepreneurs.
- **Highlights:** National finalist (top 10 teams in India) at the Aakruti design competition; presented at the India Geo Finale at Dassault Systèmes, Pune (Nov 2026); presented at BIEC.
- **Next:** Companion web app for the prototype.
- **Media:** TODO (prototype photos, CAD renders) · **Links:** GitHub TODO

### Translead Medtech: Product Design Internship
- **Type:** Internship, Summer 2026 (May–July)
- **Company:** Translead Medtech (IISc-incubated startup)
- **Role:** Product Design Intern
- **Description:** TODO (only what you're allowed to share publicly)

---

## About (for `site.json`)
- **Name:** Vismay V Chandra
- **Headline:** Mechanical Engineer & Developer
- **Education:** B.E. Mechanical Engineering (3rd year), UVCE, Bengaluru
- **Stat strip (computed from data):** software projects shipped, hardware projects, plus TODO (total tests, Play Store apps)
- **Short bio:** TODO (2–3 lines in your own voice)
- **Email / LinkedIn / GitHub / Play Store developer page:** TODO
- **Resume:** TODO (`public/resume.pdf`) · **Photo:** TODO (`public/me.webp`)
