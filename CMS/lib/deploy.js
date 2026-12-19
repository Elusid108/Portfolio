// One-click publish: build the site, commit it, push it, and wait until the
// live site serves the new build.
//
//   1. check the checkout (on main, not behind / diverged from GitHub)
//   2. build (lib/publish.js)
//   3. media repos, when enabled: commit + push each one that changed, then wait
//      for the new files to be reachable, so the site never points at missing media
//   4. main repo: commit only the generated site output and CMS/data, then push
//   5. poll <site>/version.json until it reports this build
//
// Git runs through the credential manager already set up on this machine; the CMS
// stores no tokens. DEPLOY_DRY_RUN=1 does everything except commit and push.

const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { publish } = require('./publish');
const { getProjects, getSettings } = require('./data');
const { siteConfig } = require('./share');
const mediaHost = require('./mediaHost');

const PORTFOLIO_ROOT = path.join(__dirname, '..', '..');
const MEDIA_GIT_ROOT = path.join(PORTFOLIO_ROOT, '.media-repos');
const DEPLOY_BRANCH = 'main';

// Generated site output + CMS data. Code changes are never swept into a publish.
const SITE_PATHS = [
  'index.html', '404.html', 'robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'version.json',
  'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', '.nojekyll', 'CNAME', '.gitignore',
  'assets', 'projects', 'share',
  'CMS/data/projects.json', 'CMS/data/settings.json', 'CMS/data/share-manifest.json',
  'CMS/data/tasks.json', 'CMS/data/media-shards.json'
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const mediaGitDir = (name) => path.join(MEDIA_GIT_ROOT, `${name}.git`);

function git(args, { gitDir, input, allowFail = false } = {}) {
  const full = gitDir ? [`--git-dir=${gitDir}`, `--work-tree=${PORTFOLIO_ROOT}`, ...args] : args;
  return new Promise((resolve, reject) => {
    const child = execFile('git', full, {
      cwd: PORTFOLIO_ROOT,
      windowsHide: true,
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LITERAL_PATHSPECS: '1' }
    }, (err, stdout, stderr) => {
      if (err && !allowFail) {
        const detail = (stderr || stdout || err.message).trim();
        return reject(new Error(`git ${args[0]} failed: ${detail}`));
      }
      resolve({ code: err ? (err.code || 1) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') });
    });
    if (input != null) child.stdin.end(input);
  });
}

// --- job state (one deploy at a time; the UI polls it) -------------------------

let job = null;

function isRunning() {
  return !!(job && !job.done);
}

function status() {
  return job || { done: true, idle: true };
}

function start() {
  if (isRunning()) return { started: false, running: true };
  job = { startedAt: Date.now(), step: 'check', message: 'Checking the repository…', log: [], done: false, error: null, live: false, dryRun: process.env.DEPLOY_DRY_RUN === '1' };
  run(job).catch((err) => {
    job.error = err.message;
    job.message = err.message;
    job.log.push(`ERROR: ${err.message}`);
    console.error('[deploy]', err.message);
  }).finally(() => { job.done = true; job.finishedAt = Date.now(); });
  return { started: true };
}

function step(j, name, message) {
  j.step = name;
  j.message = message;
  j.log.push(message);
  console.log(`[deploy] ${message}`);
}

// --- steps -----------------------------------------------------------------------

async function checkRepository(j) {
  const branch = (await git(['rev-parse', '--abbrev-ref', 'HEAD'])).stdout.trim();
  if (branch !== DEPLOY_BRANCH) {
    if (!j.dryRun) throw new Error(`The site publishes from the "${DEPLOY_BRANCH}" branch, but this folder is on "${branch}". Switch to ${DEPLOY_BRANCH} and publish again.`);
    j.log.push(`(dry run) on branch "${branch}", a real publish needs "${DEPLOY_BRANCH}"`);
    return;
  }
  await git(['fetch', '--quiet', 'origin', DEPLOY_BRANCH]);
  const [ahead, behind] = (await git(['rev-list', '--left-right', '--count', `HEAD...origin/${DEPLOY_BRANCH}`])).stdout.trim().split(/\s+/).map(Number);
  if (behind > 0 && ahead > 0) {
    throw new Error(`This folder and GitHub have both changed (${ahead} local commit(s), ${behind} on GitHub). Merge or rebase them in git, then publish again.`);
  }
  if (behind > 0) {
    step(j, 'check', `Updating from GitHub (${behind} new commit(s))…`);
    await git(['merge', '--ff-only', '--quiet', `origin/${DEPLOY_BRANCH}`]);
  }
}

async function pushMediaRepos(j) {
  const shards = mediaHost.loadShards();
  if (!shards.enabled) return;
  const probes = [];
  for (const repo of shards.repos) {
    const gitDir = mediaGitDir(repo.name);
    if (!fs.existsSync(gitDir)) {
      throw new Error(`Media repo "${repo.name}" is not set up on this computer. Run "npm run media-migrate" in the CMS folder.`);
    }
    const units = Object.keys(shards.folders).filter((unit) => shards.folders[unit] === repo.name)
      .filter((unit) => fs.existsSync(path.join(PORTFOLIO_ROOT, ...unit.split('/'))));
    const keep = ['.nojekyll', ...units];
    // Stage this repo's folders (adds, changes and deletions inside them)...
    await git(['add', '-f', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], { gitDir, input: keep.join('\0') });
    // ...and drop anything it still tracks that is no longer assigned to it.
    const tracked = (await git(['ls-files', '-z'], { gitDir })).stdout.split('\0').filter(Boolean);
    const stale = tracked.filter((file) => file !== '.nojekyll' && !units.some((unit) => file === unit || file.startsWith(`${unit}/`)));
    if (stale.length) await git(['rm', '--cached', '-q', '--pathspec-from-file=-', '--pathspec-file-nul'], { gitDir, input: stale.join('\0') });

    const changed = (await git(['diff', '--cached', '--name-status', '-z'], { gitDir })).stdout.split('\0').filter(Boolean);
    if (!changed.length) continue;
    const count = changed.length / 2;
    const added = [];
    for (let i = 0; i < changed.length; i += 2) if (changed[i] !== 'D') added.push(changed[i + 1]);

    if (j.dryRun) {
      j.log.push(`(dry run) ${repo.name}: ${count} media file(s) would be uploaded`);
      await git(['reset', '-q'], { gitDir });
      continue;
    }
    step(j, 'media', `Uploading ${count} media file(s) to ${repo.name}…`);
    await git(['commit', '-q', '-m', `Media update (${new Date().toISOString().slice(0, 10)})`], { gitDir });
    await git(['push', '-q', 'origin', 'HEAD:main'], { gitDir });
    if (added.length) probes.push(`${String(repo.url).replace(/\/+$/, '')}/${encodeURI(added[added.length - 1])}`);
  }

  // GitHub Pages takes a minute or so to serve what was just pushed.
  if (probes.length) {
    step(j, 'media', 'Waiting for the new media to come online…');
    const deadline = Date.now() + 5 * 60 * 1000;
    let pending = probes;
    while (pending.length && Date.now() < deadline) {
      await sleep(8000);
      const results = await Promise.all(pending.map((url) => fetch(url, { method: 'HEAD' }).then((r) => r.ok).catch(() => false)));
      pending = pending.filter((_, i) => !results[i]);
    }
    if (pending.length) throw new Error('The new media did not come online within 5 minutes, so the site was not updated. Nothing is broken: publish again in a few minutes.');
  }
}

async function commitMessage() {
  const names = (await git(['diff', '--cached', '--name-only', '-z'])).stdout.split('\0').filter(Boolean);
  const slugs = [...new Set(names.map((n) => (n.match(/^projects\/([^/]+)\//) || [])[1]).filter(Boolean))];
  const bySlug = new Map(getProjects().map((p) => [p.slug, p.title]));
  const titles = slugs.map((s) => bySlug.get(s)).filter(Boolean);
  if (!titles.length) return 'Publish site';
  if (titles.length > 6) return `Publish: ${titles.length} projects`;
  return `Publish: ${titles.slice(0, 3).join(', ')}${titles.length > 3 ? ` +${titles.length - 3} more` : ''}`;
}

async function pushSite(j) {
  const shards = mediaHost.loadShards();
  const paths = [...SITE_PATHS, ...(shards.enabled ? [] : ['media'])]
    .filter((p) => fs.existsSync(path.join(PORTFOLIO_ROOT, ...p.split('/'))));
  await git(['add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], { input: paths.join('\0') });
  const staged = (await git(['diff', '--cached', '--name-only', '-z'])).stdout.split('\0').filter(Boolean);
  if (!staged.length) {
    j.log.push('Nothing changed since the last publish.');
    return false;
  }
  if (j.dryRun) {
    j.log.push(`(dry run) ${staged.length} file(s) would be committed as "${await commitMessage()}"`);
    j.staged = staged.slice(0, 200);
    await git(['reset', '-q', '--pathspec-from-file=-', '--pathspec-file-nul'], { input: paths.join('\0') });
    return false;
  }
  step(j, 'push', `Pushing ${staged.length} file(s) to GitHub…`);
  await git(['commit', '-q', '-m', await commitMessage()]);
  await git(['push', '-q', 'origin', `HEAD:${DEPLOY_BRANCH}`]);
  return true;
}

async function waitUntilLive(j, buildId) {
  const site = siteConfig(getSettings());
  j.siteUrl = site.url;
  const deadline = Date.now() + 6 * 60 * 1000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${site.url}/version.json?cb=${Date.now()}`, { cache: 'no-store' });
      if (res.ok && (await res.json()).buildId === buildId) return true;
    } catch (_) { /* not up yet */ }
    await sleep(10000);
  }
  return false;
}

async function run(j) {
  await checkRepository(j);

  step(j, 'build', 'Building the site…');
  const built = await publish();
  j.buildId = built.buildId;
  j.warnings = built.warnings || [];
  j.share = built.share;
  j.projectPages = built.projectPages;

  await pushMediaRepos(j);
  const pushed = await pushSite(j);

  if (j.dryRun) {
    step(j, 'done', 'Dry run finished: built and checked, nothing was committed or pushed.');
    return;
  }
  step(j, 'deploy', pushed ? 'Pushed. Waiting for GitHub Pages to go live…' : 'Already up to date. Checking the live site…');
  j.live = await waitUntilLive(j, built.buildId);
  step(j, 'done', j.live
    ? `Live at ${j.siteUrl}`
    : `Pushed to GitHub, but ${j.siteUrl} has not picked up the new build yet. It usually appears within a few minutes.`);
}

module.exports = { start, status, isRunning, git, mediaGitDir, MEDIA_GIT_ROOT, PORTFOLIO_ROOT, SITE_PATHS };
