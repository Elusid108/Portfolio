// Where published media is served from.
//
// Everything in CMS/data stores site-relative paths ("media/Art/Pyramid/a.webp").
// A build asks this module how to address them:
//
//   - preview builds, and publishing while media still lives in the main repo:
//     unchanged, relative to the site
//   - publishing with media repos (data/media-shards.json, "enabled": true): an
//     absolute URL on the GitHub Pages site of the repo that holds the file
//
// GitHub Pages allows 1 GB per published site, so media is spread over several
// small repos. The unit of assignment is one project folder
// (media/<Category>/<Project>); anything shallower (media/headshot.webp,
// media/Resume/cv.pdf) is its own unit. A unit never moves once assigned, so
// published URLs stay stable.

const fs = require('fs');
const path = require('path');

const PORTFOLIO_ROOT = path.join(__dirname, '..', '..');
const SHARDS_PATH = path.join(__dirname, '..', 'data', 'media-shards.json');
// Stop adding new projects to a repo at this size; GitHub's limit is 1 GB per site.
const REPO_SOFT_CAP = 800 * 1024 * 1024;

const isMediaPath = (value) => typeof value === 'string' && /^media\//.test(value);

function localResolver() {
  return () => null;
}

function loadShards() {
  try {
    const raw = JSON.parse(fs.readFileSync(SHARDS_PATH, 'utf-8'));
    return {
      enabled: raw.enabled === true,
      repos: Array.isArray(raw.repos) ? raw.repos.filter((r) => r && r.name && r.url) : [],
      folders: raw.folders && typeof raw.folders === 'object' ? raw.folders : {}
    };
  } catch (_) {
    return { enabled: false, repos: [], folders: {} };
  }
}

function saveShards(shards) {
  const sorted = {};
  for (const key of Object.keys(shards.folders).sort()) sorted[key] = shards.folders[key];
  const json = JSON.stringify({ enabled: shards.enabled === true, repos: shards.repos, folders: sorted }, null, 2) + '\n';
  if (fs.existsSync(SHARDS_PATH) && fs.readFileSync(SHARDS_PATH, 'utf-8') === json) return;
  fs.mkdirSync(path.dirname(SHARDS_PATH), { recursive: true });
  fs.writeFileSync(SHARDS_PATH, json, 'utf-8');
}

// "media/Art/Pyramid/models/a.glb" -> "media/Art/Pyramid"; shallower paths are their own unit.
function unitFor(webPath) {
  const parts = String(webPath || '').replace(/^\/+/, '').split('/').filter(Boolean);
  if (parts[0] !== 'media' || parts.length < 2) return null;
  return parts.length >= 4 ? parts.slice(0, 3).join('/') : parts.join('/');
}

function sizeOf(abs) {
  let stat;
  try { stat = fs.lstatSync(abs); } catch (_) { return 0; }
  if (stat.isFile()) return stat.size;
  if (!stat.isDirectory()) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(abs)) {
    if (entry.startsWith('_')) continue; // _trash and other private folders
    total += sizeOf(path.join(abs, entry));
  }
  return total;
}

// Every assignable unit under media/ with its size in bytes.
function listUnits(root = PORTFOLIO_ROOT) {
  const mediaDir = path.join(root, 'media');
  const units = [];
  if (!fs.existsSync(mediaDir)) return units;
  for (const top of fs.readdirSync(mediaDir, { withFileTypes: true })) {
    if (top.name.startsWith('_')) continue;
    const topAbs = path.join(mediaDir, top.name);
    if (!top.isDirectory()) { units.push({ unit: `media/${top.name}`, bytes: sizeOf(topAbs) }); continue; }
    for (const child of fs.readdirSync(topAbs)) {
      if (child.startsWith('_')) continue;
      units.push({ unit: `media/${top.name}/${child}`, bytes: sizeOf(path.join(topAbs, child)) });
    }
  }
  return units;
}

function repoSizes(shards, units) {
  const sizes = Object.fromEntries(shards.repos.map((r) => [r.name, 0]));
  for (const { unit, bytes } of units) {
    const repo = shards.folders[unit];
    if (repo in sizes) sizes[repo] += bytes;
  }
  return sizes;
}

// Gives every unassigned unit a repo (the emptiest one with room) and forgets
// units that no longer exist. Mutates `shards`; returns what changed.
function assignUnits(shards, units, cap = REPO_SOFT_CAP) {
  if (!shards.repos.length) throw new Error('No media repos are configured.');
  const present = new Set(units.map((u) => u.unit));
  const removed = Object.keys(shards.folders).filter((unit) => !present.has(unit));
  for (const unit of removed) delete shards.folders[unit];

  const names = new Set(shards.repos.map((r) => r.name));
  const sizes = repoSizes(shards, units);
  const added = [];
  const pending = units.filter((u) => !names.has(shards.folders[u.unit])).sort((a, b) => b.bytes - a.bytes);
  for (const { unit, bytes } of pending) {
    const target = shards.repos.map((r) => r.name).sort((a, b) => sizes[a] - sizes[b])[0];
    if (sizes[target] + bytes > cap && sizes[target] > 0) {
      const mb = (n) => `${Math.round(n / 1048576)} MB`;
      throw new Error(`The media repos are full (emptiest is ${target} at ${mb(sizes[target])}; "${unit}" needs ${mb(bytes)}). Add another media repo with "npm run media-migrate -- --add-repo".`);
    }
    shards.folders[unit] = target;
    sizes[target] += bytes;
    added.push(unit);
  }
  return { added, removed, sizes };
}

function shardResolver(shards) {
  const urls = Object.fromEntries(shards.repos.map((r) => [r.name, String(r.url).replace(/\/+$/, '')]));
  return (webPath) => {
    const clean = String(webPath || '').replace(/^\/+/, '');
    const base = urls[shards.folders[unitFor(clean)]];
    return base ? `${base}/${encodeURI(clean)}` : null;
  };
}

// Resolver for a real publish: media-repo URLs when media repos are enabled
// (assigning any new project folders first), otherwise relative paths.
function publishResolver() {
  const shards = loadShards();
  if (!shards.enabled) return localResolver();
  assignUnits(shards, listUnits());
  saveShards(shards);
  return shardResolver(shards);
}

// Rewrites every "media/..." string in project / settings data (and media URLs
// inside authored rich text) through `resolve`. Returns a new value.
function rewriteMedia(value, resolve) {
  if (typeof value === 'string') {
    if (isMediaPath(value)) return resolve(value) || value;
    if (value.includes('media/') && /<[a-z]/i.test(value)) {
      return value.replace(/(\s(?:src|href|poster)=")(media\/[^"]+)"/gi, (m, attr, p) => `${attr}${resolve(p) || p}"`);
    }
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => rewriteMedia(v, resolve));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = rewriteMedia(v, resolve);
    return out;
  }
  return value;
}

module.exports = {
  REPO_SOFT_CAP, SHARDS_PATH,
  isMediaPath, localResolver, rewriteMedia,
  loadShards, saveShards, unitFor, listUnits, repoSizes, assignUnits, shardResolver, publishResolver
};
