# Deploying vismaychandra.com

This site is fully static (Astro builds plain HTML, CSS, JS and images into `dist/`).
It is set up for **Cloudflare Pages** (free): every `git push` to the main branch rebuilds
and publishes the site in about a minute.

You do these steps once. Nothing here costs money, except the domain itself if you don't own it yet.

---

## What's already in the repo

| File | What it does |
|---|---|
| `package.json` → `npm run build` | Type-checks, then builds the site into `dist/` (pages, OG images, sitemap, robots.txt) |
| `.node-version` | Tells Cloudflare to build with Node 24 (Astro needs Node 22.23 or newer) |
| `public/_headers` | Cache rules (build files cached for a year) and basic security headers |
| `src/pages/sitemap.xml.ts`, `robots.txt.ts` | Generate `/sitemap.xml` and `/robots.txt` from the project data |

> **This PC only:** Windows Smart App Control blocks one of Astro's native files here, so after
> any `npm install` run `npm run fix:wasm`. Cloudflare builds on Linux and doesn't need it.

---

## Step 1 · Put the code on GitHub

1. Sign in at <https://github.com> and create a **new repository**, e.g. `vismaychandra.com`.
   Private or public are both fine. **Don't** tick "Add a README" (the repo already has files).
2. In this folder, connect it and push. GitHub shows these exact commands on the empty repo's page.
   Use your own username:

   ```powershell
   git remote add origin https://github.com/<your-username>/vismaychandra.com.git
   ```

   ```powershell
   git branch -M main
   ```

   ```powershell
   git push -u origin main
   ```

   The first push opens a browser window to sign in to GitHub.

## Step 2 · Create the Cloudflare Pages project

1. Create a free account at <https://dash.cloudflare.com/sign-up> (or sign in).
2. Go to **Workers & Pages → Create application → From Git repository → Continue with GitHub**.
   (Cloudflare now deploys static sites as a Worker with static assets; `wrangler.jsonc` in the
   repo tells it to serve `dist/`.)
3. Authorise GitHub and pick the repository from Step 1.
4. Build settings:

   | Setting | Value |
   |---|---|
   | Project name | `vismaychandra` (must match `name` in `wrangler.jsonc`) |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` |
   | Root directory / path | *(leave empty, or `/`)* |

5. Click **Deploy**. When the build finishes you get a URL like
   `https://vismaychandra.<your-subdomain>.workers.dev`. Open it and check the site works.

> **Older Pages flow** (if your dashboard still offers *Pages → Connect to Git*): Framework preset
> **Astro**, build command `npm run build`, output directory `dist`. Either way works.

From now on, **every push to `main` redeploys automatically.** Pushes to other branches get their
own preview URLs, which is handy for trying changes.

## Step 3 · Connect vismaychandra.com

### 3a. If you don't own the domain yet
Buy it at **Cloudflare Registrar** (dashboard → *Domain Registration → Register Domains*). It sells
domains at cost, about US$10/year for a `.com`, and the domain is then already on Cloudflare: skip to 3c.

### 3b. If you bought it somewhere else (GoDaddy, Namecheap, Hostinger…)
1. Cloudflare dashboard → **Add a domain** → enter `vismaychandra.com` → choose the **Free** plan.
2. Cloudflare shows two **nameservers** (like `xxx.ns.cloudflare.com`).
3. At your registrar, find **Nameservers**, choose "custom", and paste those two. Save.
4. Wait for Cloudflare's "your domain is active" email (usually under an hour, at most 24 h).

### 3c. Attach the domain to the site
1. **Workers & Pages →** your project **→ Settings → Domains & Routes → Add → Custom domain** (Pages projects: **Custom domains → Set up a custom domain**)**.
2. Enter `vismaychandra.com` → **Activate domain**. Cloudflare creates the DNS record for you.
3. Repeat with `www.vismaychandra.com`, so both addresses work.
4. Optional but tidy: send `www` to the bare domain. Go to **Rules → Redirect Rules → Create rule**,
   choose the template *"Redirect from WWW to root"*, and save.

HTTPS certificates are automatic. Give it a few minutes, then open <https://vismaychandra.com>.

## Step 4 · A subdomain per project (`hexagon.vismaychandra.com` …)

Each project app is deployed on its **own** (wherever it lives). A subdomain just points a nice
name at it. The ones planned in `projects.json` are:
`jokercad`, `hexagon`, `damaru`, `vastr`, `aataa` (`.vismaychandra.com`).

**If the project is another Cloudflare Pages project** (easiest):
open *that* project → **Custom domains → Set up a custom domain** → `hexagon.vismaychandra.com`.
Cloudflare adds the CNAME record itself.

**If it's hosted elsewhere** (Vercel, Netlify, Firebase, Render…):
1. In that host's dashboard, add the custom domain `hexagon.vismaychandra.com`. It tells you
   the target to point at.
2. In Cloudflare: **your domain → DNS → Records → Add record**:

   | Type | Name | Target | Proxy status |
   |---|---|---|---|
   | `CNAME` | `hexagon` | the target the host gave you, e.g. `cname.vercel-dns.com` | **DNS only** (grey cloud) |

   Use *DNS only* for Vercel/Netlify/Firebase; they issue their own HTTPS certificate and
   that fails behind Cloudflare's proxy.
3. Wait for the host to show the domain as verified.

**Then put the link on the portfolio:** in `src/data/projects.json`, change that project's
`"live": "TODO: planned https://hexagon.vismaychandra.com"` to just
`"live": "https://hexagon.vismaychandra.com"`, commit and push. The LAUNCH button, the BOM
LINK column and the search data all update from that one field.

## Step 5 · Google Search Console (so "Vismay Chandra" finds the site)

1. Open <https://search.google.com/search-console> → **Add property** → choose **Domain** →
   enter `vismaychandra.com`.
2. Google asks you to add a **TXT record**. Since the domain is on Cloudflare, click
   **"Verify with Cloudflare"** if it's offered (one click). Otherwise copy the TXT value, then
   go to Cloudflare **DNS → Add record → Type `TXT`, Name `@`**, paste it, and press **Verify**.
3. In Search Console: **Sitemaps** → enter `sitemap.xml` → **Submit**.
   (Full address: `https://vismaychandra.com/sitemap.xml`.)
4. **URL inspection** → paste `https://vismaychandra.com/` → **Request indexing**.

Google usually lists a new site within a few days to two weeks. It helps a lot to link to the
site from your **LinkedIn** (Contact info → Website) and **GitHub** profile: those are also
listed in the site's structured data (`sameAs`), which tells Google they're the same person.

## Checking social previews

After deploying, paste the URL into:
- LinkedIn Post Inspector: <https://www.linkedin.com/post-inspector/>
- <https://www.opengraph.xyz/>

You should see the drawing-sheet image (`/og/home.png`; each project has its own `/og/<slug>.png`).
LinkedIn caches previews: use the inspector to refresh it after changes.

---

## Everyday updates

```powershell
git add -A
```

```powershell
git commit -m "Describe the change"
```

```powershell
git push
```

Cloudflare rebuilds and the change is live in about a minute. If a build fails, the old version
stays up. Open the project's **Deployments** tab to read the build log.

## Troubleshooting

- **Build fails with a Node version error:** check `.node-version` is committed (it says `24`).
- **Build fails in `astro check`:** a TypeScript error. Run `npm run build` locally to see it.
- **New project page missing:** make sure its entry in `projects.json` doesn't have `"hidden": true`.
- **Old social preview image:** refresh it in LinkedIn Post Inspector; images are cached for a day.
