#!/usr/bin/env node
// Moves media/ out of the main repo into small "media repos", each published as
// its own GitHub Pages site, so no single site goes over GitHub's 1 GB limit.
// The files stay exactly where they are on disk; only where git tracks them changes.
//
//   npm run media-migrate                      # show the plan (changes nothing)
//   npm run media-migrate -- --apply           # create the repos, upload, switch over
//   npm run media-migrate -- --add-repo        # later: add one more repo when the others fill up
//   npm run media-migrate -- --repos 4         # plan / apply with a different repo count
//
// Needs the GitHub CLI (gh) signed in with access to the account that owns this repo.
// Safe to re-run: finished steps are skipped.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const mediaHost = require('../lib/mediaHost');
const { git, mediaGitDir, MEDIA_GIT_ROOT, PORTFOLIO_ROOT } = require('../lib/deploy');

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const ADD_REPO = args.includes('--add-repo');
const repoArg = args.indexOf('--repos');
const mb = (n) => `${Math.round(n / 1048576)} MB`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function gh(ghArgs, { allowFail = false } = {}) {
  try {
    return execFileSync('gh', ghArgs, { cwd: PORTFOLIO_ROOT, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (err) {
    if (allowFail) return null;
    throw new Error(`gh ${ghArgs.slice(0, 3).join(' ')} failed: ${(err.stderr || err.message).toString().trim()}`);
  }
}

async function owner() {
  const url = (await git(['remote', 'get-url', 'origin'])).stdout.trim();
  const m = url.match(/github\.com[:/]([^/]+)\/[^/]+?(\.git)?$/);
  if (!m) throw new Error(`Could not read the GitHub account from the origin remote (${url}).`);
  return m[1];
}

async function ensureRepo(account, name) {
  const full = `${account}/${name}`;
  if (gh(['repo', 'view', full, '--json', 'name'], { allowFail: true }) === null) {
    console.log(`  creating github.com/${full}`);
    gh(['repo', 'create', full, '--public', '--description', 'Media for chrismoore.me (managed by the Portfolio CMS)']);
  }
  const gitDir = mediaGitDir(name);
  if (!fs.existsSync(gitDir)) {
    fs.mkdirSync(MEDIA_GIT_ROOT, { recursive: true });
    await git(['init', '-q', '--initial-branch=main'], { gitDir });
    await git(['remote', 'add', 'origin', `https://github.com/${full}.git`], { gitDir });
  }
  return gitDir;
}

async function uploadRepo(gitDir, name, units) {
  await git(['add', '-f', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], { gitDir, input: ['.nojekyll', ...units].join('\0') });
  const staged = (await git(['diff', '--cached', '--name-only', '-z'], { gitDir, allowFail: true })).stdout.split('\0').filter(Boolean);
  const hasHead = (await git(['rev-parse', '--verify', '-q', 'HEAD'], { gitDir, allowFail: true })).code === 0;
  if (staged.length || !hasHead) {
    console.log(`  ${name}: committing ${staged.length} file(s)`);
    await git(['commit', '-q', '--allow-empty', '-m', hasHead ? 'Media update' : 'Initial media import'], { gitDir });
  }
  console.log(`  ${name}: uploading (this can take several minutes)`);
  await git(['push', '-q', '-u', 'origin', 'HEAD:main'], { gitDir });
}

function ensurePages(account, name) {
  const full = `${account}/${name}`;
  let info = gh(['api', `repos/${full}/pages`], { allowFail: true });
  if (info === null) {
    gh(['api', '-X', 'POST', `repos/${full}/pages`, '-f', 'source[branch]=main', '-f', 'source[path]=/']);
    info = gh(['api', `repos/${full}/pages`]);
  }
  return String(JSON.parse(info).html_url || '').replace(/\/+$/, '');
}

async function waitFor(url) {
  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    const ok = await fetch(url, { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
    if (ok) return true;
    await sleep(10000);
  }
  return false;
}

async function main() {
  const account = await owner();
  const shards = mediaHost.loadShards();
  const units = mediaHost.listUnits();
  const total = units.reduce((s, u) => s + u.bytes, 0);

  if (ADD_REPO) {
    if (!shards.repos.length) throw new Error('Media repos are not set up yet. Run without --add-repo first.');
    shards.repos.push({ name: `portfolio-media-${shards.repos.length + 1}`, url: '' });
  } else if (!shards.repos.length) {
    const wanted = repoArg !== -1 ? Number(args[repoArg + 1]) : Math.max(2, Math.ceil(total / (600 * 1024 * 1024)));
    for (let i = 1; i <= wanted; i++) shards.repos.push({ name: `portfolio-media-${i}`, url: '' });
  }
  // Plan against placeholder URLs; the real ones come from GitHub once Pages is on.
  for (const repo of shards.repos) if (!repo.url) repo.url = `https://${account.toLowerCase()}.github.io/${repo.name}`;

  const { sizes } = mediaHost.assignUnits(shards, units);
  console.log(`\nmedia/ is ${mb(total)} in ${units.length} folders. Plan:`);
  for (const repo of shards.repos) {
    const count = Object.values(shards.folders).filter((r) => r === repo.name).length;
    console.log(`  ${repo.name}: ${mb(sizes[repo.name])} in ${count} folder(s)  ->  ${repo.url}/`);
  }
  if (!APPLY) {
    console.log('\nNothing was changed. Run again with "-- --apply" to create the repos and upload.');
    return;
  }

  console.log('\nCreating repos and uploading:');
  for (const repo of shards.repos) {
    const gitDir = await ensureRepo(account, repo.name);
    const mine = Object.keys(shards.folders).filter((unit) => shards.folders[unit] === repo.name);
    await uploadRepo(gitDir, repo.name, mine);
    repo.url = ensurePages(account, repo.name);
    console.log(`  ${repo.name}: published at ${repo.url}/`);
  }

  console.log('\nWaiting for GitHub Pages to serve the files:');
  for (const repo of shards.repos) {
    const sample = units.map((u) => u.unit).find((unit) => shards.folders[unit] === repo.name && /\.[a-z0-9]+$/i.test(unit))
      || Object.keys(shards.folders).find((unit) => shards.folders[unit] === repo.name);
    let probe = sample;
    const abs = path.join(PORTFOLIO_ROOT, ...sample.split('/'));
    if (fs.statSync(abs).isDirectory()) {
      const file = fs.readdirSync(abs).find((f) => fs.statSync(path.join(abs, f)).isFile());
      probe = file ? `${sample}/${file}` : null;
    }
    if (!probe) continue;
    const url = `${repo.url}/${encodeURI(probe)}`;
    if (!(await waitFor(url))) throw new Error(`${url} is not reachable yet. Wait a few minutes and run this command again; finished steps are skipped.`);
    console.log(`  ok  ${url}`);
  }

  shards.enabled = true;
  mediaHost.saveShards(shards);

  // The main repo stops tracking media/ (the files stay on disk).
  const ignorePath = path.join(PORTFOLIO_ROOT, '.gitignore');
  const ignore = fs.existsSync(ignorePath) ? fs.readFileSync(ignorePath, 'utf-8') : '';
  if (!/^\/?media\/\s*$/m.test(ignore)) {
    fs.writeFileSync(ignorePath, `${ignore.replace(/\s*$/, '\n')}\n# Media lives in the portfolio-media-N repos (see CMS/data/media-shards.json)\nmedia/\n`, 'utf-8');
  }
  await git(['rm', '-r', '-q', '--cached', '--ignore-unmatch', 'media']);

  console.log('\nDone. Media now publishes from its own repos.');
  console.log('Open the CMS and click Publish: that rebuilds the site with the new media addresses and removes media/ from the main site.');
}

main().catch((err) => { console.error(`\n${err.message}`); process.exit(1); });
