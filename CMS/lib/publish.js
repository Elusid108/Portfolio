const fs = require('fs');
const path = require('path');
const { getProjects, getSettings, writeJSON } = require('./data');
const { ensureSlugs } = require('./slug');
const share = require('./share');
const pages = require('./pages');
const { buildSite } = require('./build');
const mediaHost = require('./mediaHost');
const crypto = require('crypto');

const PORTFOLIO_ROOT = path.join(__dirname, '..', '..');
const TEMPLATE_PATH = path.join(__dirname, '..', 'template', 'Portfolio Template.html');
// Preview builds go here (gitignored), so previewing never touches the published files.
const PREVIEW_ROOT = path.join(__dirname, '..', '.preview');
// Keeps the local server alive while a preview tab is open (see /api/session).
const PREVIEW_SESSION_SCRIPT = '<script>try { new EventSource("/api/session"); } catch (_) {}</script>';
// Shared three.js viewer used by both the admin UI and the published site.
// Inlined at publish time so the viewer is ready as soon as a model opens.
const MODEL_VIEWER_CORE_PATH = path.join(__dirname, '..', 'public', 'js', 'model-viewer-core.js');

// Models with more parts than this ship their per-part colours as a sidecar JSON
// next to the GLB instead of inside index.html (one model alone was ~370 KB).
const INLINE_PARTS_LIMIT = 50;

// Only what the homepage needs is embedded in index.html. Everything a project
// page shows beyond its card lives in projects/<slug>/data.json and is fetched
// when a visitor opens that project.
const DETAIL_FIELDS = ['longDescription', 'specs', 'gallery', 'files', 'related', 'video', 'imageThumb', 'bannerFit'];

function projectSummary(project) {
  if (!project.slug) return project; // no page to fetch from: keep it whole
  const out = { ...project, hasDetail: true };
  for (const key of DETAIL_FIELDS) delete out[key];
  return out;
}

// CMS-only fields that the site never reads.
const CMS_ONLY_FIELDS = ['specsData', 'linkHeroImages', 'slugHistory', 'draft'];

function readModelViewerCore() {
  if (!fs.existsSync(MODEL_VIEWER_CORE_PATH)) return '';
  const src = fs.readFileSync(MODEL_VIEWER_CORE_PATH, 'utf-8');
  // Never let the inlined source terminate the surrounding <script> tag.
  return src.replace(/<\/script/gi, '<\\/script');
}

function isDraft(project) {
  return project.draft === true;
}

function relatedTargetId(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('#project/')) return null;
  try {
    return decodeURIComponent(url.slice('#project/'.length));
  } catch {
    return url.slice('#project/'.length);
  }
}

function absFromWeb(webPath) {
  const abs = path.resolve(PORTFOLIO_ROOT, ...String(webPath).split('/'));
  const rel = path.relative(PORTFOLIO_ROOT, abs);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? abs : null;
}

function webExists(webPath) {
  const abs = webPath && !/^[a-z]+:/i.test(webPath) ? absFromWeb(webPath) : null;
  return !!(abs && fs.existsSync(abs));
}

// "media/X/foo.webp" -> "media/X/foo-thumb.webp" when the CMS generated one.
function thumbSibling(webPath) {
  if (!webPath || /-thumb\.[a-z0-9]+$/i.test(webPath)) return '';
  const candidate = webPath.replace(/(\.[a-z0-9]+)$/i, '-thumb$1');
  return candidate !== webPath && webExists(candidate) ? candidate : '';
}

// Writes <model>.parts.json beside the GLB (only when it changed) and returns its web path.
function writePartsSidecar(modelUrl, parts) {
  const web = modelUrl.replace(/\.glb$/i, '.parts.json');
  const abs = absFromWeb(web);
  if (!abs || web === modelUrl) return null;
  const json = JSON.stringify(parts);
  if (!fs.existsSync(abs) || fs.readFileSync(abs, 'utf-8') !== json) {
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, json, 'utf-8');
  }
  return web;
}

function slimGalleryItem(item, sidecars) {
  if (!item || typeof item !== 'object' || !Array.isArray(item.parts)) return item;
  if (item.parts.length <= INLINE_PARTS_LIMIT || typeof item.url !== 'string') return item;
  const partsUrl = writePartsSidecar(item.url, item.parts);
  if (!partsUrl) return item;
  sidecars.add(partsUrl);
  const { parts, ...rest } = item;
  return { ...rest, partsUrl, partsCount: parts.length };
}

// Remove sidecars left behind by models that were deleted or slimmed down.
function pruneSidecars(allProjects, keep) {
  const dirs = new Set();
  for (const p of allProjects) {
    for (const g of p.gallery || []) {
      const url = typeof g === 'string' ? g : g?.url;
      if (url && /\.glb$/i.test(url)) {
        const abs = absFromWeb(url);
        if (abs) dirs.add(path.dirname(abs));
      }
    }
  }
  const keepAbs = new Set([...keep].map((w) => absFromWeb(w)));
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      const abs = path.join(dir, entry);
      if (entry.endsWith('.parts.json') && !keepAbs.has(abs)) {
        try { fs.unlinkSync(abs); } catch (_) { /* ignore */ }
      }
    }
  }
}

function projectsForPublish(allProjects, sidecars = new Set()) {
  const draftIds = new Set(allProjects.filter(isDraft).map(p => String(p.id)));
  return allProjects.filter(p => !isDraft(p)).map(p => {
    const out = { ...p };
    for (const key of CMS_ONLY_FIELDS) delete out[key];
    if (Array.isArray(p.related) && p.related.length) {
      out.related = p.related.filter(r => {
        const id = relatedTargetId(r.url);
        return !id || !draftIds.has(String(id));
      });
    }
    if (Array.isArray(p.gallery)) out.gallery = p.gallery.map(g => slimGalleryItem(g, sidecars));
    const imageThumb = thumbSibling(p.image);
    if (imageThumb) out.imageThumb = imageThumb;
    return out;
  });
}

/**
 * Builds the site.
 *   publish()                  -> the real output at the repo root
 *   publish({ preview: true }) -> the same site in CMS/.preview/, local media, no analytics
 */
// GA4 tag for every published page. Empty when no (valid) measurement ID is set.
function analyticsSnippet(settings) {
  const id = String(settings.ga_measurement_id || '').trim();
  if (!/^G-[A-Z0-9]{4,20}$/.test(id)) return '';
  return `<!-- Google Analytics (GA4) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
    <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');</script>`;
}

async function publish({ preview = false } = {}) {
  const outRoot = preview ? PREVIEW_ROOT : PORTFOLIO_ROOT;
  const OUTPUT_PATH = path.join(outRoot, 'index.html');
  // Previews always use local media; a publish uses media-repo URLs once media repos are enabled.
  const mediaUrl = preview ? mediaHost.localResolver() : mediaHost.publishResolver();
  pages.setMediaResolver(mediaUrl);
  fs.mkdirSync(outRoot, { recursive: true });

  // Every project gets a permanent URL slug the first time it is published.
  const allProjects = getProjects();
  if (ensureSlugs(allProjects)) writeJSON('projects.json', allProjects);

  const sidecars = new Set();
  const projects = projectsForPublish(allProjects, sidecars);
  pruneSidecars(allProjects, sidecars);
  const settings = getSettings();
  const exportData = mediaHost.rewriteMedia({ projects, settings }, mediaUrl);

  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error('Portfolio Template.html not found in template/ directory');
  }

  // Compile JSX + Tailwind first, against the raw template (and the markup of the
  // static project pages), then fill in the data.
  const template = fs.readFileSync(TEMPLATE_PATH, 'utf-8');
  const pagesSource = fs.readFileSync(path.join(__dirname, 'pages.js'), 'utf-8');
  const projectHtml = projects.map(p => `${p.description || ''}${p.longDescription || ''}${p.specs || ''}`).join('\n');
  const built = await buildSite(template, [pagesSource, projectHtml], outRoot, readModelViewerCore());
  let html = built.html;

  // "<" is escaped so rich text containing "</script>" or "<!--" can't end the data block.
  const jsonString = JSON.stringify({ ...exportData, projects: exportData.projects.map(projectSummary) }).replace(/</g, '\\u003c');

  if (html.includes('{{PORTFOLIO_DATA}}')) {
    html = html.replace('{{PORTFOLIO_DATA}}', () => jsonString);
  } else {
    html = html.replace('</body>', () => `<script>window.PORTFOLIO_DATA = ${jsonString};</script>\n</body>`);
  }


  // Open Graph / Twitter tags for the site itself (share/cards/site.jpg is
  // rendered by the admin UI and uploaded just before publish).
  if (html.includes('{{SITE_META}}')) {
    html = html.replace('{{SITE_META}}', () => share.buildSiteMeta(settings));
  }

  // Homepage as plain HTML + structured data, so the site is readable without
  // JavaScript (search engines, AI agents). Analytics only on real publishes.
  const analytics = preview ? '' : analyticsSnippet(settings);
  html = html.replace('{{SITE_TITLE}}', () => share.escapeHtml(share.siteTitleTag(settings)));
  html = html.replace('{{STRUCTURED_DATA}}', () => pages.homeJsonLd(projects, settings));
  html = html.replace('{{ANALYTICS}}', () => analytics);
  html = html.replace('{{STATIC_HOME}}', () => pages.homeStaticHtml(projects, settings));

  // Identifies this exact build; the deploy step polls the live site for it.
  const detailJson = exportData.projects.filter((p) => p.slug).map((p) => [p.slug, JSON.stringify(p)]);
  const buildId = crypto.createHash('sha1').update(html).update(JSON.stringify(detailJson)).digest('hex').slice(0, 12);
  html = html.replace('{{BUILD_ID}}', () => buildId);
  if (preview) {
    const at = html.lastIndexOf('</body>');
    if (at !== -1) html = `${html.slice(0, at)}${PREVIEW_SESSION_SCRIPT}\n${html.slice(at)}`;
  }

  fs.writeFileSync(OUTPUT_PATH, html, 'utf-8');
  fs.writeFileSync(path.join(outRoot, 'version.json'), JSON.stringify({ buildId }) + '\n', 'utf-8');

  // Static project pages, legacy share/<id> forwards, sitemap/robots/404, favicons.
  let projectPages = { written: 0, removed: 0, total: 0 };
  let sharePages = { written: 0, removed: 0 };
  let prunedCards = 0;
  // The project pages and sitemap are what search engines and shared links open,
  // so a failure there fails the publish instead of leaving stale pages behind.
  try {
    projectPages = pages.writeProjectPages(projects, settings, {
      cssPath: built.cssPath, outRoot, mediaUrl, bodyEnd: preview ? PREVIEW_SESSION_SCRIPT : '', headEnd: analytics
    });
    pages.writeSeoFiles(projects, settings, { outRoot });
    for (const [slug, json] of detailJson) {
      pages.writeIfChanged(path.join(outRoot, 'projects', slug, 'data.json'), json);
    }
  } catch (err) {
    console.error('[pages] failed to write project pages:', err);
    throw new Error(`index.html was written, but the project pages or sitemap were not: ${err.message}`);
  }
  // Favicons and legacy share forwards are secondary: report, don't fail.
  const warnings = [];
  try {
    await pages.writeFavicons({ outRoot });
  } catch (err) {
    console.error('[pages] failed to write favicons:', err.message);
    warnings.push(`Favicons were not updated: ${err.message}`);
  }
  try {
    // Legacy share/<id> forwards only matter on the live site.
    if (!preview) {
      sharePages = share.writeProjectPages(projects, settings);
      prunedCards = share.pruneCards(projects);
    }
  } catch (err) {
    console.error('[share] failed to write share pages:', err.message);
    warnings.push(`Share forwarding pages were not updated: ${err.message}`);
  }

  return {
    success: true,
    preview,
    buildId,
    warnings,
    outputPath: OUTPUT_PATH,
    html,
    bytes: Buffer.byteLength(html),
    assets: { css: built.cssPath, js: built.jsPath },
    projectPages,
    share: {
      pages: sharePages.written,
      removedPages: sharePages.removed,
      prunedCards,
      siteCard: share.cardWebPath('site'),
      siteUrl: share.siteConfig(settings).url
    }
  };
}

module.exports = { publish, PREVIEW_ROOT };
