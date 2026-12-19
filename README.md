# Chris Moore Designs — Portfolio

This is the source for my personal portfolio website — a showcase of work spanning lighting design, art installations, electronics, apps, fabrication, and systems integration.

The local authoring tool is **CMS v2.9.0 Local**.

The live site (`[index.html](index.html)`) is a static single-page app built with React 18. The page ships with the homepage as plain HTML (so search engines and AI agents can read it without running JavaScript), a short summary of each project, and loads a project's full detail when it is opened. It needs no backend, so GitHub Pages or any static host can serve it. When you publish, the CMS precompiles the page's JSX (esbuild) and its Tailwind CSS into `assets/`, so visitors never download a compiler. Publishing also writes a readable, search-indexable page per project under `[projects/](projects/)`, forwarding pages and social preview cards under `[share/](share/)`, and `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, `404.html` and favicons.

Projects are organized into six categories that map to folders under `[media/](media/)`:

- **Lighting**
- **Art**
- **Fixtures**
- **Software**
- **Tooling**
- **Systems**

## Repository Structure

```
Portfolio/
├── CNAME                # Pins GitHub Pages to chrismoore.me
├── .nojekyll            # Stops Pages from skipping share/ or rewriting paths
├── .github/workflows/pages.yml  # Deploys only the site output (not CMS/) to GitHub Pages
├── index.html          # Published static site (generated — edit via the CMS, not by hand)
├── assets/              # Generated: app.<hash>.js (compiled JSX) + site.<hash>.css (compiled Tailwind)
├── projects/<slug>/     # Generated: one static, crawlable page per published project
├── sitemap.xml, robots.txt, 404.html, favicon.svg, favicon-32.png, apple-touch-icon.png  # Generated
├── share/               # Generated social-sharing output (commit alongside index.html)
│   ├── <id>.html            # Legacy share links: Open Graph tags + instant forward to projects/<slug>/
│   └── cards/               # 1200x630 preview cards: <id>.jpg per project + site.jpg (hero board)
├── media/               # Project images/video/3D models, organized by category/project
│   └── <Category>/<Project>/
│       ├── *.webp, *.mp4        # Images (+ -thumb), videos (+ -poster)
│       ├── files/               # Downloadable attachments
│       └── models/              # 3D models: <name>.glb preview + poster (originals are never stored)
├── CMS/                 # Local admin tool used to edit content & publish index.html
│   ├── server.js               # Express server (API + admin UI + preview)
│   ├── lib/
│   │   ├── data.js              # Project/settings/tasks CRUD, ordering & featured logic
│   │   ├── gemini.js            # Server-side Gemini interview / short / long copy
│   │   ├── media.js             # Image / file / 3D model upload handling, relocation & trash
│   │   ├── video.js             # ffmpeg video transcoding + poster frames
│   │   ├── share.js             # Open Graph meta, share/<id>.html forwards, share cards
│   │   ├── build.js             # esbuild JSX + Tailwind compile -> assets/app.<hash>.js, site.<hash>.css
│   │   ├── pages.js             # projects/<slug>/ pages, sitemap, robots, 404, favicons
│   │   ├── slug.js              # Permanent per-project URL slugs (+ forwards for renamed ones)
│   │   └── publish.js           # Runs the build and injects data + viewer core + meta -> index.html
│   ├── prompts/
│   │   ├── writing-guide.md     # Shared system prompt (per-category interview and long banks)
│   │   └── sputnik.txt          # Voice sample (gitignored; never published)
│   ├── public/
│   │   ├── index.html           # The admin UI itself
│   │   └── js/
│   │       ├── model-viewer-core.js  # three.js GLB viewer shared by the CMS and the site
│   │       ├── model-tools.js        # STL / 3MF / STEP -> GLB; native GLB pass-through
│   │       ├── share-cards.js        # Canvas renderer for social preview cards
│   │       └── gemini-*.js           # Gemini settings + copy helpers
│   ├── template/
│   │   └── Portfolio Template.html   # Site template with {{PORTFOLIO_DATA}}, {{STATIC_HOME}} etc. placeholders
│   ├── data/
│   │   ├── projects.json        # Source of truth for all portfolio projects
│   │   ├── settings.json        # Site-wide settings (about, socials, contact form, sharing)
│   │   ├── tasks.json           # CMS-only task list (never published)
│   │   └── share-manifest.json  # Fingerprints of last-written share cards (CMS-local)
│   └── scripts/
│       ├── migrate.js           # Re-extracts data from a published index.html
│       └── reencode-videos.js   # Re-encodes existing videos down to the 720p web cap, in place
```

## How the CMS Works

The `CMS/` folder is a local, single-user content management tool built specifically for this site. It's a small Node.js/Express app that runs on your machine, lets you edit project content and media through a browser-based admin UI, and "publishes" by regenerating the static `index.html` at the repo root. There is no database and no server component on the live, deployed site — the CMS only exists locally, as an authoring tool.

```mermaid
flowchart LR
    ui["Admin UI<br/>localhost:3000"] -->|"REST API"| server["Express Server"]
    server --> jsonData["CMS/data/*.json"]
    server --> mediaFiles["media/ folder<br/>(WebP via Sharp)"]
    ui -->|"Publish"| server
    ui -->|"share cards (canvas)"| server
    server -->|"inject JSON + viewer + meta"| template["CMS/template/<br/>Portfolio Template.html"]
    template -->|"write"| output["index.html<br/>(repo root)"]
    server -->|"write"| sharePages["share/<id>.html<br/>share/cards/*.jpg"]
    output --> hosting["GitHub Pages /<br/>static hosting"]
    sharePages --> hosting
```

### Getting Started

```bash
cd CMS
npm install
npm start
```

Then open `http://localhost:3000` in a browser. The CMS has no login, so the server only listens on `127.0.0.1` (set `HOST` to override) and rejects API writes that come from other sites' pages. On Windows, double-click `[CMS/launch.bat](CMS/launch.bat)`: it starts the server with no console window and the server opens the admin UI itself. If the CMS is already running it just opens the browser.

The server shuts itself down about 10 seconds after the last CMS or preview tab closes, once any running upload, video encode or publish has finished (and after 2 minutes if no tab ever connects). `npm start -- --keep-alive` (or `CMS_KEEP_ALIVE=1`) keeps it running. With no console, output goes to `CMS/logs/cms.log` (the previous run is kept as `cms.prev.log`).

Every save of `projects.json` / `settings.json` is written to a temporary file and renamed into place, and the last 20 versions are kept in `CMS/data/backups/`. If a data file is ever unreadable the CMS loads the newest good backup and keeps the damaged file beside it.

### Editing Content

The admin UI lets you manage, per project:

- Title, category, and tags. Project tags are pills: click an available skill to add it, drag to reorder, × to remove
- Independent **card thumbnail** and **page banner** images, each with a cropped preview sized like the live site (16:9 card, 8:3 banner). They start linked so one upload fills both; uncheck **Link thumbnail and banner** to assign different photos. Crops overlay an alignment grid (rule of thirds or golden ratio, toggleable) and a rotate slider (−180° to 180°)
- Short and long descriptions on the **Story** tab, edited with a rich-text (Quill) editor. Sparkle buttons on those toolbars can generate copy through Gemini (API key in Settings; writing prompts stay on the server and are never published). Interview questions and long-copy shape are steered by the project's category (Lighting, Art, Fixtures, Software, Tooling, Systems; Sculpture follows Art)
- A gallery of images, self-hosted videos, YouTube links and **3D models**, with drag-to-reorder (drag the tile) and thumbnail previews. Edit popups show the cropped thumbnail
- A **3D model editor** per model: live preview, click a point to orbit around it (click empty space to return to the model center), per-part color and opacity (slider, exact number field, or mouse wheel over either), up-axis (Z-up / Y-up), and "capture thumbnail from this view"
- Action links — website, launch app, GitHub, shop. Related project links show the live card title, description, and cropped thumbnail when they point at another project on the site
- Downloadable files (name, URL, optional description, license, and toast thumbnail with WebP upload + 16:9 crop); the edit popup shows that cropped preview
- **Featured** and **WIP** flags
- Recycle-bin actions (gallery, files, related links, specs, tasks, and the project itself) ask for confirmation before removing anything

It also has a **Tasks** screen (rail item next to Main Interface) for a site-wide work list: tasks and one level of sub-tasks, grouped by status (To do / In progress / Blocked / Done). Check a parent task to mark it and all sub-tasks done; click a row to expand description and notes; the pencil opens the full editor. Drag to reorder within a status group. Changes save automatically on blur (no Save button). The Done group starts collapsed. Tasks live in `[CMS/data/tasks.json](CMS/data/tasks.json)` and are **never published** to the live site.

It also has a "Main Interface" settings screen for site-wide configuration:

- About Me text and headshot
- Skills by category as draggable pills (order is the About Me order); + adds a pill
- Resume (PDF upload or URL; the View Resume buttons hide when it's empty), an optional Shop link (the Visit Shop button hides when it's empty), and a toggle for the animated LED field behind the hero
- Social links (email, Instagram, LinkedIn, GitHub)
- Sharing & social previews — public site URL (`https://chrismoore.me`), site title and one-line description used for Open Graph / Twitter cards
- EmailJS credentials for the contact form (service ID, template ID, public key)

Projects can be reordered and moved between categories via drag-and-drop, and the UI tracks unsaved changes so you're warned before navigating away from edits in progress.

### Data Storage

All content lives in plain JSON files, not a database:

- `[CMS/data/projects.json](CMS/data/projects.json)` — every project and its metadata
- `[CMS/data/settings.json](CMS/data/settings.json)` — global site settings
- `[CMS/data/tasks.json](CMS/data/tasks.json)` — CMS-only task list (not included in publish)

`[CMS/lib/data.js](CMS/lib/data.js)` handles reading and writing this data, and enforces a few content rules automatically:

- Marking a project **Featured** clears the Featured flag on any other project in the same category, so only one project per category is ever featured.
- Each project has an `order` value scoped to its category, used to control display order; new projects and re-categorized projects have their order recalculated automatically.

### Media Pipeline

Image uploads are handled by `[CMS/lib/media.js](CMS/lib/media.js)` using the [Sharp](https://sharp.pixelplumbing.com/) library:

- Every uploaded image is converted to **WebP** (quality 85) for smaller file sizes.
- EXIF orientation is corrected automatically so photos don't appear rotated.
- Files are saved into `media/<Category>/<Project Name>/`, matching the folder structure the published site expects.

A **Convert Media** action in the admin UI batch-converts any leftover non-WebP images already in `media/`, moves the originals into an `archive/` folder, and automatically rewrites any references to those files in `projects.json` and `settings.json`.

Videos go through `[CMS/lib/video.js](CMS/lib/video.js)` (ffmpeg): H.264 MP4 (CRF 26, faststart) with the short side capped at 720 px (1280x720 landscape, 720x1280 portrait) at 30fps, audio stripped unless requested, plus a WebP poster frame and thumbnail. `npm run reencode-videos` brings older uploads down to the same cap in place (same filenames, so project data doesn't change).

#### 3D models (STL, 3MF, STEP, GLB)

Gallery rows can also hold 3D models. Pick **3D** in the gallery toolbar and choose `.stl`, `.3mf`, `.step`, `.stp`, or `.glb` files:

1. CAD files are converted **in the admin browser** by `[CMS/public/js/model-tools.js](CMS/public/js/model-tools.js)` — STL and 3MF via three.js loaders, STEP via OpenCascade compiled to WebAssembly (`occt-import-js`, served from `node_modules` at `/vendor/occt`) — then exported as a single **GLB**. Native `.glb` files are parsed for parts and uploaded **as-is** (no re-export), so materials and textures stay intact.
2. Only the GLB is uploaded (`POST /api/media/upload-model`) into `media/<Category>/<Project>/models/`. Original STL/3MF/STEP never leave your machine, are not committed to the repo, and the viewer offers no download. Printable files still go through the project's **Downloadable files** section if you want to share them.
3. A default thumbnail is captured automatically, then the **3D editor** opens: each part (body/object in the source file) gets a color picker and an opacity control — drag the slider, type an exact percentage, or hover either and use the mouse wheel (Shift for 5% steps) — so the preview can match the real object (e.g. a translucent diffuser). You can also switch the up axis and re-capture the thumbnail from any angle; the crop tool always shows the latest capture.

The gallery item stores everything the site needs:

```json
{
  "type": "model",
  "url": "media/Art/Pyramid/models/pyramid.glb",
  "format": "3mf",
  "up": "z",
  "parts": [
    { "name": "Body", "color": "#c0c0c0", "opacity": 1 },
    { "name": "Diffuser", "color": "#ffffff", "opacity": 0.35 }
  ],
  "poster": "media/Art/Pyramid/models/pyramid-poster.webp",
  "thumbnail": "media/Art/Pyramid/models/pyramid-poster-thumb.webp"
}
```

On the live site, models open in the lightbox in a three.js viewer (`[CMS/public/js/model-viewer-core.js](CMS/public/js/model-viewer-core.js)`, published as `assets/viewer.<hash>.js` and fetched the first time a visitor opens a model). Auto-rotate is on by default; visitors can turn it off. The model's bounding-box center is placed at the origin. Left-click a point on the mesh to orbit around that point; click empty space (or Reset) to return the pivot to the center. Drag to orbit, right-drag or two-finger drag to pan, wheel or pinch to zoom — mouse, touch and stylus all go through pointer events. After a pan, the camera trucks via a view offset; the click-pivot is session-only and is not stored in the gallery JSON. three.js is loaded from a CDN import map only when a model is actually opened, so pages without models pay nothing. Self-hosted videos without audio loop by default; videos with audio do not. The lightbox has no share control — visitors share the project page instead. Opening a related in-site project remounts the project dialog at the top so the previous banner cannot flash through.

### Preview and Publish

The header has two buttons:

- **Preview** saves pending edits, builds the site into `CMS/.preview/` (not tracked by git, analytics off, local media) and opens it at `http://localhost:3000/preview/`. Nothing in the repository's published files changes and nothing is pushed.
- **Publish** saves pending edits, renders any changed social cards, then runs `[CMS/lib/deploy.js](CMS/lib/deploy.js)`:
  1. Checks the folder is on `main` and not behind or diverged from GitHub (fast-forwards if it is only behind).
  2. Builds the site (below).
  3. If media repos are enabled, commits and pushes each media repo that changed and waits until the new files are reachable.
  4. Commits **only** the generated site output and `CMS/data/` (never code changes) as `Publish: <changed projects>` and pushes to `main`.
  5. Polls `https://chrismoore.me/version.json` until it reports the new build, then shows **Live**.

  Git uses the credentials already set up on the computer; the CMS stores no tokens. Any git error is shown as-is in the publish dialog. `DEPLOY_DRY_RUN=1` builds and lists what would be committed without committing or pushing.

The build (`[CMS/lib/publish.js](CMS/lib/publish.js)`):

1. Reads the current `projects.json` and `settings.json` (drafts are excluded). Any project without a URL `slug` gets a permanent one, saved back to `projects.json`.
2. Compiles `[CMS/template/Portfolio Template.html](CMS/template/Portfolio%20Template.html)` with `[CMS/lib/build.js](CMS/lib/build.js)` into `assets/`: `app.<hash>.js` (the site), `vendor.<hash>.js` (React, self-hosted), `viewer.<hash>.js` (3D viewer, loaded on demand), `site.<hash>.css` and `fonts/` (Inter and JetBrains Mono, self-hosted). A compile error stops the publish.
3. Writes `index.html` with: a summary of every project as JSON, the homepage as plain HTML inside `#root` (replaced by the app when it starts, and left in place if the app fails), JSON-LD structured data (Person, WebSite, project list), the Open Graph tags, and the analytics tag.
4. Writes per project: `projects/<slug>/index.html` (readable page with breadcrumb and structured data), `data.json` (full detail, fetched when the project is opened on the homepage) and `index.md` (Markdown copy for AI agents) — `[CMS/lib/pages.js](CMS/lib/pages.js)`.
5. Writes `sitemap.xml` (with last-modified dates), `robots.txt`, `llms.txt` (index of the site for AI agents), `llms-full.txt` (every project in one Markdown file), `404.html`, favicons, `version.json`, and the `share/<id>.html` forwards. Pages and cards for projects that are no longer published are removed.

A failure writing project pages or the sitemap fails the publish; favicon or share-page problems are reported as warnings.

All of these are **generated output** — change content in the CMS and publish again rather than editing the files.

### Search engines, AI agents and analytics

- **Image descriptions:** each gallery image has a *Description (alt text)* field in its edit popup, with a *Draft with Gemini* button. The Media tab shows how many images still lack one. Without one, the caption or "`<title>` — `<category>` project, image N of M" is used.
- **Settings → Sharing:** *Your name* and *Role* feed the page title and structured data. *Google Analytics measurement ID* (`G-…`) puts GA4 on the homepage and every project page; leave it empty to turn analytics off. Previews never load analytics.
- Opening a project on the homepage is reported to GA4 as a view of `/projects/<slug>/`, so **Reports → Engagement → Pages and screens** shows one row per project whether visitors arrived directly or through the homepage. Events: `model_open`, `video_play`, `contact_submit`, `filter_tag`.

### Media repos (GitHub Pages 1 GB limit)

GitHub Pages allows 1 GB per published site, and `media/` alone is larger than that. `npm run media-migrate` (in `CMS/`, from the `main` checkout) moves media into small public repos (`portfolio-media-1`, `-2`, …), each its own Pages site:

- Run it with no arguments to see the plan; `-- --apply` creates the repos with the GitHub CLI, uploads, and stops the main repo tracking `media/`. It can be re-run safely.
- Files stay in `media/` on disk. Each media repo's git data lives in `.media-repos/` (ignored) and tracks only its own project folders, listed in `CMS/data/media-shards.json`.
- New project folders go to the emptiest repo on the next publish; a repo stops taking new projects at 800 MB. When all are full, publish says so: run `npm run media-migrate -- --add-repo --apply`.
- Published pages then use absolute media URLs (`https://<account>.github.io/portfolio-media-N/media/...`); previews keep using local files.
- Renaming or re-categorising a project moves its folder, so its media is uploaded again under the new name on the next publish.

`npm run resize-images` reports how much space existing full-size images would save at the cap new uploads get (2400 px long side); `-- --apply` rewrites them in place.

### Social sharing (Open Graph)

The site is a single page with hash routing (`#project/<id>`), and social crawlers ignore URL fragments, so a hash link alone would always show the generic site preview. Publishing therefore produces:

- `share/cards/<id>.jpg` — a 1200x630 card per project: the project thumbnail with the title, short description, category, and `chrismoore.me` on it. Remade only when those fields, the thumbnail file, or site branding change.
- `share/cards/site.jpg` — a site card built from the hero board (the featured thumbnail from each of the six categories). Remade when the hero tiles or site title/description/url change.
- `projects/<slug>/` — a full, readable page per project: story, specs, gallery, downloads with license, links and related projects. It carries `og:*` / `twitter:*` tags pointing at that card, a canonical URL and JSON-LD. It works without JavaScript and is what search engines index. An "Open in interactive portfolio" link goes to `/#project/<id>`. Slugs never change on their own. Renaming one in the CMS (Links tab) keeps the old address working as a forward.
- `share/<id>.html` — kept so links that were already shared keep working. It has the same tags and forwards instantly to `projects/<slug>/`.

The first publish after upgrading the CMS rebuilds every card and writes `[CMS/data/share-manifest.json](CMS/data/share-manifest.json)`. Later publishes skip unchanged cards. A card-layout change in `share-cards.js` is a `RENDERER_VERSION` bump in `[CMS/lib/share.js](CMS/lib/share.js)`, which remakes the set once.

The **Share** button on a project (and the copy-link buttons in the CMS project list) hands out `https://chrismoore.me/projects/<slug>/`, which is what should be pasted into Facebook, LinkedIn, X, iMessage, etc. `index.html` itself carries the site-wide tags, so sharing the bare domain also gets a rich preview. The public URL, title and description live in Settings.

Share links and card images only work on `chrismoore.me` once that domain is answered by GitHub Pages (see **Custom domain** below). While Squarespace still owns the domain, every path — including `/share/<id>` and `/share/cards/<id>.jpg` — 301s to the GitHub Pages homepage, and Facebook/LinkedIn scrape the generic site tags with no project image.

### Migrating Existing Data

`[CMS/scripts/migrate.js](CMS/scripts/migrate.js)` can extract the embedded project/settings JSON out of an already-published `index.html` and write it back into `CMS/data/projects.json` and `CMS/data/settings.json`. This is useful for recovering data from a manually-edited `index.html`, or for importing from an earlier version of this project that stored content in Google Sheets instead of local JSON.

```bash
cd CMS
npm run migrate
```

### Deploying Changes

**Publish** in the CMS does this for you (see above). What happens on GitHub:

1. The push to `main` starts the **Deploy site** workflow (`.github/workflows/pages.yml`), which copies only the site output into a Pages artifact and deploys it. `CMS/`, which holds drafts, tasks and settings, is never served. One-time setup: repo **Settings → Pages → Source: GitHub Actions**.
2. GitHub Pages serves the site at `https://chrismoore.me` (a project site under a custom domain is mounted at the domain root, so `/share/670` maps to `share/670.html`).

Code changes (anything under `CMS/` other than `CMS/data/`) are never included in a publish; commit those yourself.

### Custom domain (chrismoore.me)

`site_url` in Settings is already `https://chrismoore.me`. A repo-root `CNAME` file pins GitHub Pages to that host. Squarespace must **stop answering** the domain or every path will keep 301ing to the homepage and social previews will stay broken.

One-time cutover:

1. Push a commit that includes `CNAME` and `.nojekyll`.
2. Repo **Settings → Pages**: set Custom domain to `chrismoore.me`, check **Enforce HTTPS**, and wait for the TLS certificate.
3. At the registrar, **remove** Squarespace A / CNAME / forwarding records. For the apex domain add GitHub's A records (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and the IPv6 AAAA set from [GitHub's custom-domain docs](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Optional: `www` CNAME → `elusid108.github.io`.
4. After DNS and HTTPS are green, re-scrape `https://chrismoore.me/share/670` in the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) and [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/). Until then, `chrismoore.me/share/...` will still 301 to the homepage.

A working check after the flip: `https://chrismoore.me/share/670` should be `200` from GitHub (not a Squarespace 301), and `https://chrismoore.me/share/cards/670.jpg` should be `image/jpeg`.

## Tech Stack

**Admin tool (CMS)**

- Node.js, Express, Multer — local server and file uploads
- HTML, Tailwind CSS (CDN), Quill.js, Phosphor Icons — admin UI
- Sharp — image processing (WebP conversion, EXIF correction, share-card JPEGs)
- ffmpeg (`fluent-ffmpeg` + static binaries) — video transcoding
- three.js (CDN import map) + `occt-import-js` (OpenCascade WASM) — STL / 3MF / STEP to GLB conversion, native GLB import, and 3D preview
- HTML Canvas — social preview card rendering
- Flat JSON files — data storage

**Published site**

- React 18.3.1 (self-hosted in `assets/`, deferred)
- Inter and JetBrains Mono (self-hosted variable fonts)
- JSX precompiled with esbuild at publish time
- Tailwind CSS v3, compiled at publish time
- three.js (CDN import map, loaded on demand) — 3D model viewer
- EmailJS — serverless contact form (loaded only when a message is sent)
- Google Analytics 4 (measurement ID from Settings)

## Notes

- `CMS/.gitignore` excludes `node_modules/` and `CMS/.uploads/` (a temporary staging directory used during file uploads).
- The CMS is intended for local/single-user use only — it has no authentication and is not designed to be deployed publicly.
