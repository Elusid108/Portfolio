// --- Log file -----------------------------------------------------------------
// launch.bat starts the server with no visible window, so everything written to
// the console also goes to CMS/logs/cms.log (the previous run is kept as cms.prev.log).
(function teeConsoleToFile() {
  const fs = require('fs');
  const path = require('path');
  try {
    const dir = path.join(__dirname, 'logs');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'cms.log');
    if (fs.existsSync(file)) fs.renameSync(file, path.join(dir, 'cms.prev.log'));
    const util = require('util');
    for (const level of ['log', 'info', 'warn', 'error']) {
      const original = console[level].bind(console);
      console[level] = (...args) => {
        original(...args);
        try {
          fs.appendFileSync(file, `${new Date().toISOString()} [${level}] ${util.format(...args)}\n`);
        } catch (_) { /* logging must never break the server */ }
      };
    }
  } catch (_) { /* no log file: keep running with console only */ }
})();

const express = require('express');
const { exec, execFile } = require('child_process');
const multer = require('multer');
const path = require('path');
const os = require('os');
const fs = require('fs');
const data = require('./lib/data');
const media = require('./lib/media');
const video = require('./lib/video');
const disk = require('./lib/disk');
const gemini = require('./lib/gemini');
const { publish, PREVIEW_ROOT } = require('./lib/publish');
const share = require('./lib/share');
const deploy = require('./lib/deploy');

// SSE connections for video progress: jobId -> res
const sseClients = new Map();

const app = express();
const PORT = process.env.PORT || 3000;
const PORTFOLIO_ROOT = path.join(__dirname, '..');
// CMS_KEEP_ALIVE=1 (dev / automated previews): don't open a browser, never auto-exit.
const KEEP_ALIVE = process.env.CMS_KEEP_ALIVE === '1' || process.argv.includes('--keep-alive');

// Use OS temp directory for multer uploads so OneDrive never locks them.
const UPLOAD_TEMP_DIR = path.join(os.tmpdir(), 'portfolio-cms-uploads');
fs.mkdirSync(UPLOAD_TEMP_DIR, { recursive: true });

// Sweep orphan temp files older than 1 hour on startup
(function cleanupOrphanTemps() {
  try {
    const cutoff = Date.now() - 60 * 60 * 1000;
    for (const entry of fs.readdirSync(UPLOAD_TEMP_DIR)) {
      const fullPath = path.join(UPLOAD_TEMP_DIR, entry);
      try {
        const stat = fs.statSync(fullPath);
        if (stat.isFile() && stat.mtimeMs < cutoff) {
          fs.unlinkSync(fullPath);
        }
      } catch (_) { /* ignore individual file errors */ }
    }
  } catch (_) { /* directory may not exist yet on first run */ }
})();

// Share cards arrive as base64 JPEG data URLs (dozens of ~150 KB images per publish).
app.use(express.json({ limit: '100mb' }));

// The CMS has no login, so it only listens on this machine (see app.listen) and
// refuses state-changing API calls that come from another site's page (a form or
// fetch aimed at localhost from anything you have open in the browser).
const HOST = process.env.HOST || '127.0.0.1';
function isLocalOrigin(value) {
  if (!value) return true; // curl, scripts, same-origin navigation without Origin
  try {
    const { hostname, port } = new URL(value);
    return ['localhost', '127.0.0.1', '[::1]'].includes(hostname) && String(port || 80) === String(PORT);
  } catch (_) {
    return false;
  }
}
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
app.use((req, res, next) => {
  // DNS rebinding: a hostile domain pointed at 127.0.0.1 still carries its own Host header.
  if (!LOCAL_HOSTNAMES.has(req.hostname)) return res.status(403).send('Forbidden host');
  next();
});
app.use('/api', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  if (isLocalOrigin(req.get('origin') || req.get('referer'))) return next();
  res.status(403).json({ error: 'Cross-site request blocked' });
});

// --- Lifecycle: the server lives exactly as long as a CMS tab is open ----------
// Every admin / preview tab holds one /api/session stream open. When the last one
// closes the server waits a moment (a reload reconnects), lets running work finish
// (uploads, video encodes, publish), then exits.
const SESSION_GRACE_MS = 10 * 1000;
const NO_SESSION_STARTUP_MS = 2 * 60 * 1000;
const sessions = new Set();
let busyRequests = 0;
let everConnected = false;
let exitTimer = null;

function shutdown(reason) {
  console.log(`[lifecycle] ${reason} — shutting down.`);
  for (const res of sseClients.values()) { try { res.end(); } catch (_) { /* ignore */ } }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}

function scheduleExitCheck(delay) {
  if (KEEP_ALIVE) return;
  clearTimeout(exitTimer);
  exitTimer = setTimeout(() => {
    if (sessions.size > 0) return;
    if (busyRequests > 0 || deploy.isRunning()) return scheduleExitCheck(1000); // let the encode / upload / publish finish
    shutdown(everConnected ? 'Last CMS tab closed' : 'No CMS tab connected after launch');
  }, delay);
}

// In-flight writes. Counted until the handler answers, not until the socket
// closes, so work continues to completion after its tab is gone.
app.use('/api', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  busyRequests++;
  let counted = true;
  const done = () => { if (counted) { counted = false; busyRequests--; } };
  const end = res.end;
  res.end = function (...args) { done(); return end.apply(this, args); };
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ app: 'portfolio-cms', sessions: sessions.size, busy: busyRequests, keepAlive: KEEP_ALIVE });
});

app.get('/api/session', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  res.write('data: {"ready":true}\n\n');
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  sessions.add(res);
  everConnected = true;
  clearTimeout(exitTimer);
  req.on('close', () => {
    clearInterval(ping);
    sessions.delete(res);
    if (sessions.size === 0) scheduleExitCheck(SESSION_GRACE_MS);
  });
});

app.use(express.static(path.join(__dirname, 'public')));
app.use('/media', express.static(path.join(PORTFOLIO_ROOT, 'media')));
app.use('/share', express.static(path.join(PORTFOLIO_ROOT, 'share'), { extensions: ['html'] }));
// Published site output, so /preview renders exactly what GitHub Pages will serve.
app.use('/assets', express.static(path.join(PORTFOLIO_ROOT, 'assets')));
app.use('/projects', express.static(path.join(PORTFOLIO_ROOT, 'projects')));
for (const file of ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'robots.txt', 'sitemap.xml', '404.html']) {
  app.get(`/${file}`, (req, res) => res.sendFile(path.join(PORTFOLIO_ROOT, file), (err) => { if (err) res.status(404).end(); }));
}
// OpenCascade WASM (STEP tessellation) — served to the admin UI for in-browser model conversion
app.use('/vendor/occt', express.static(path.join(__dirname, 'node_modules', 'occt-import-js', 'dist')));

// Local preview: the site built by POST /api/preview-build into CMS/.preview/
// (current saved edits, local media, no analytics). Nothing here is published.
app.use('/preview/media', express.static(path.join(PORTFOLIO_ROOT, 'media')));
app.use('/preview/share', express.static(path.join(PORTFOLIO_ROOT, 'share'), { extensions: ['html'] }));
app.use('/preview', express.static(PREVIEW_ROOT, { extensions: ['html'] }));
app.get('/preview', (req, res) => {
  res.status(404).send('No preview has been built yet. Click Preview in the CMS header.');
});

app.post('/api/preview-build', async (req, res) => {
  try {
    const result = await publish({ preview: true });
    res.json({ success: true, buildId: result.buildId, warnings: result.warnings, projectPages: result.projectPages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const upload = multer({
  dest: UPLOAD_TEMP_DIR,
  limits: { fileSize: 50 * 1024 * 1024 }
});

const uploadVideo = multer({
  dest: UPLOAD_TEMP_DIR,
  limits: { fileSize: 500 * 1024 * 1024 }
});

const uploadModel = multer({
  dest: UPLOAD_TEMP_DIR,
  limits: { fileSize: 300 * 1024 * 1024 }
});

// --- Projects ---

app.get('/api/projects', (req, res) => {
  try {
    res.json(data.getProjects());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    let incoming = req.body;
    const oldProject = incoming.id
      ? data.getProjects().find(p => String(p.id) === String(incoming.id)) || null
      : null;
    // Always relocate media for existing projects. relocateAsset is a no-op
    // when a file is already in the canonical path, so this is safe to run
    // on every save — it fixes stale paths from prior category/title changes.
    if (incoming.id) {
      const { project: relocated, moved, warnings } = media.relocateProject(incoming);
      incoming = relocated;
      if (warnings.length) console.warn('[relocate] missing files:', warnings);
      if (moved > 0) console.log(`[relocate] moved ${moved} file(s) for project "${incoming.title}"`);
    }
    const result = data.saveProject(incoming);
    try {
      const trashResult = await media.trashDroppedAssets(oldProject, result.project);
      if (trashResult.moved > 0) {
        console.log(`[trash] moved ${trashResult.moved} unused file(s) after save of "${result.project?.title}"`);
      }
      if (trashResult.warnings.length) console.warn('[trash] after save:', trashResult.warnings);
    } catch (err) {
      console.error('[trash] after save:', err.message);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  try {
    const oldProject = data.getProjects().find(p => String(p.id) === String(req.params.id)) || null;
    const result = data.deleteProject(req.params.id);
    try {
      const trashResult = await media.trashDroppedAssets(oldProject, null);
      if (trashResult.moved > 0) {
        console.log(`[trash] moved ${trashResult.moved} unused file(s) after delete`);
      }
      if (trashResult.warnings.length) console.warn('[trash] after delete:', trashResult.warnings);
    } catch (err) {
      console.error('[trash] after delete:', err.message);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects/reorder', (req, res) => {
  try {
    res.json(data.reorderProjects(req.body.items));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Settings ---

app.get('/api/settings', (req, res) => {
  try {
    res.json(data.getSettings());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/storage', (req, res) => {
  try {
    res.json(disk.getStorage(PORTFOLIO_ROOT));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/gemini', async (req, res) => {
  try {
    const result = await gemini.runTask(req.body || {});
    res.json(result);
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message });
  }
});

app.post('/api/gemini/alt', async (req, res) => {
  try {
    res.json(await gemini.draftAlt(req.body || {}, PORTFOLIO_ROOT));
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/settings', async (req, res) => {
  try {
    const oldSettings = data.getSettings();
    const result = data.saveSettings(req.body);
    try {
      const trashResult = await media.trashDroppedAssets(oldSettings, req.body);
      if (trashResult.moved > 0) {
        console.log(`[trash] moved ${trashResult.moved} unused file(s) after settings save`);
      }
      if (trashResult.warnings.length) console.warn('[trash] after settings save:', trashResult.warnings);
    } catch (err) {
      console.error('[trash] after settings save:', err.message);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Tasks (CMS-only; never published) ---

app.get('/api/tasks', (req, res) => {
  try {
    res.json(data.getTasks());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tasks', (req, res) => {
  try {
    res.json(data.saveTasks(req.body || {}));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Media ---

app.post('/api/media/upload', upload.single('file'), async (req, res) => {
  try {
    const { category, project } = req.body;
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    if (!category || !project) return res.status(400).json({ error: 'Category and project name required' });

    const result = await media.processUpload(req.file, category, project);
    res.json({ success: true, path: result.path, thumbnail: result.thumbnail });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Resume / CV document for the site's "View Resume" buttons (stored in media/Resume/).
app.post('/api/media/upload-resume', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const relativePath = media.processResumeUpload(req.file);
    res.json({ success: true, path: relativePath });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/media/upload-file', upload.single('file'), async (req, res) => {
  try {
    const { category, project } = req.body;
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    if (!category || !project) return res.status(400).json({ error: 'Category and project name required' });
    const relativePath = await media.processFileUpload(req.file, category, project);
    res.json({ success: true, path: relativePath });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3D model upload: the admin UI converts STL/3MF/STEP to GLB in the browser
// (native .glb is parsed then sent as-is) plus the source format / filename.
app.post('/api/media/upload-model', uploadModel.single('glb'), async (req, res) => {
  try {
    const { category, project, format, originalName } = req.body;
    if (!req.file) return res.status(400).json({ error: 'No GLB uploaded' });
    if (!category || !project) return res.status(400).json({ error: 'Category and project name required' });
    const result = await media.processModelUpload(req.file, category, project, { format, originalName });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SSE endpoint — client subscribes before starting a video upload
app.get('/api/media/video-progress/:jobId', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  // Tell the client the channel is open so it can safely start the POST
  res.write(`data: ${JSON.stringify({ ready: true })}\n\n`);
  sseClients.set(req.params.jobId, res);
  req.on('close', () => sseClients.delete(req.params.jobId));
});

app.post('/api/media/upload-video', uploadVideo.single('file'), async (req, res) => {
  try {
    const { category, project, jobId } = req.body;
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    if (!category || !project) return res.status(400).json({ error: 'Category and project name required' });

    const keepAudio = req.body.keepAudio === 'true' || req.body.keepAudio === true;
    const sseRes = jobId ? sseClients.get(jobId) : null;
    const sendProgress = (percent, timemark) => {
      if (sseRes && !sseRes.writableEnded) {
        sseRes.write(`data: ${JSON.stringify({ percent, timemark })}\n\n`);
      }
    };

    const result = await video.processVideoUpload(req.file, category, project, sseRes ? sendProgress : null, keepAudio);

    if (sseRes && !sseRes.writableEnded) {
      sseRes.write(`data: ${JSON.stringify({ percent: 100, done: true })}\n\n`);
      sseRes.end();
      sseClients.delete(jobId);
    }

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/media/fix-structure', async (req, res) => {
  try {
    const result = media.fixFileStructure();
    const publishResult = await publish();
    res.json({ success: true, ...result, published: publishResult.success });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/media/cleanup', async (req, res) => {
  try {
    const trashBefore = await media.trashUnusedMedia();
    if (trashBefore.moved > 0) {
      console.log(`[trash] cleanup moved ${trashBefore.moved} unused file(s)`);
    }
    const projects = data.getProjects();
    const settings = data.getSettings();
    const renameResult = await media.renameReferencedMedia(projects, settings);
    if (renameResult.renamed > 0) {
      console.log(`[rename] cleanup renamed ${renameResult.renamed} media file(s)`);
    }
    const trashAfter = await media.trashUnusedMedia();
    if (trashAfter.moved > 0) {
      console.log(`[trash] post-rename moved ${trashAfter.moved} unused file(s)`);
    }
    const warnings = [
      ...(trashBefore.warnings || []),
      ...(renameResult.warnings || []),
      ...(trashAfter.warnings || [])
    ];
    if (warnings.length) console.warn('[cleanup]', warnings);
    const publishResult = await publish();
    const moved = trashBefore.moved + trashAfter.moved;
    res.json({
      success: true,
      moved,
      trashed: moved,
      files: [...(trashBefore.files || []), ...(trashAfter.files || [])],
      renamed: renameResult.renamed,
      skippedAlreadyNamed: renameResult.skippedAlreadyNamed,
      missing: renameResult.missing,
      warnings,
      published: publishResult.success
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Publish ---

// Which share cards actually need a canvas remake (missing JPEG or changed inputs).
app.get('/api/share-cards/plan', (req, res) => {
  try {
    res.json(share.planCards(data.getProjects(), data.getSettings()));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Social preview cards rendered by the admin UI (canvas -> JPEG data URLs).
// Called right before /api/publish so the meta tags can reference them.
app.post('/api/share-cards', async (req, res) => {
  try {
    const result = await share.writeCards(req.body?.cards || [], data.getProjects(), data.getSettings());
    if (result.warnings.length) console.warn('[share] card warnings:', result.warnings);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/publish', async (req, res) => {
  try {
    const result = await publish();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// One-click publish: build, commit, push, wait for the live site (lib/deploy.js).
// Starts the job and returns; the UI polls /api/deploy/status.
app.post('/api/deploy', (req, res) => {
  res.json(deploy.start());
});

app.get('/api/deploy/status', (req, res) => {
  res.json(deploy.status());
});

// Generate thumbnails for existing projects that lack them
app.post('/api/media/generate-thumbnails', async (req, res) => {
  try {
    const sharp = require('sharp');
    const projects = data.getProjects();
    let generated = 0;
    let skipped = 0;

    for (const project of projects) {
      // Project hero image thumbnail
      if (project.image && project.image.startsWith('media/')) {
        const imagePath = path.join(PORTFOLIO_ROOT, ...project.image.split('/'));
        if (fs.existsSync(imagePath)) {
          const parsed = path.parse(imagePath);
          const thumbPath = path.join(parsed.dir, `${parsed.name}-thumb.webp`);
          const thumbWebPath = project.image.replace(parsed.base, `${parsed.name}-thumb.webp`);

          if (!project.thumbnail || !fs.existsSync(path.join(PORTFOLIO_ROOT, ...project.thumbnail.split('/')))) {
            try {
              await sharp(imagePath)
                .rotate()
                .resize(800, null, { withoutEnlargement: true })
                .webp({ quality: 75 })
                .toFile(thumbPath);
              project.thumbnail = thumbWebPath;
              generated++;
            } catch (err) {
              console.error(`Thumbnail failed for ${project.title} hero:`, err.message);
              skipped++;
            }
          } else { skipped++; }
        } else { skipped++; }
      } else { skipped++; }

      // Gallery items
      if (Array.isArray(project.gallery)) {
        for (let i = 0; i < project.gallery.length; i++) {
          const item = project.gallery[i];
          const url = typeof item === 'string' ? item : (item?.url || '');
          const isVideo = /\.(mp4|webm|mov|avi)$/i.test(url);
          const isModel = /\.glb$/i.test(url) || (typeof item === 'object' && item?.type === 'model');
          if (isModel) { skipped++; continue; } // model posters are captured in the CMS model editor
          const existingThumb = typeof item === 'object' ? (item?.thumbnail || '') : '';

          if (existingThumb && fs.existsSync(path.join(PORTFOLIO_ROOT, ...existingThumb.split('/')))) {
            skipped++;
            continue;
          }

          // For videos: generate thumbnail from poster
          if (isVideo) {
            const poster = typeof item === 'object' ? (item?.poster || '') : '';
            if (!poster || !poster.startsWith('media/')) { skipped++; continue; }
            const posterPath = path.join(PORTFOLIO_ROOT, ...poster.split('/'));
            if (!fs.existsSync(posterPath)) { skipped++; continue; }

            const parsed = path.parse(posterPath);
            const thumbName = `${parsed.name}-thumb.webp`;
            const thumbPath = path.join(parsed.dir, thumbName);
            const thumbWebPath = poster.replace(parsed.base, thumbName);

            try {
              await sharp(posterPath)
                .rotate()
                .resize(800, null, { withoutEnlargement: true })
                .webp({ quality: 75 })
                .toFile(thumbPath);
              if (typeof item === 'string') {
                project.gallery[i] = { url: item, thumbnail: thumbWebPath };
              } else {
                item.thumbnail = thumbWebPath;
              }
              generated++;
            } catch (err) {
              console.error(`Gallery thumb failed for ${project.title}[${i}]:`, err.message);
              skipped++;
            }
            continue;
          }

          // For images: generate thumbnail from the image itself
          if (!url.startsWith('media/')) { skipped++; continue; }
          if (/youtube\.com|youtu\.be/i.test(url)) { skipped++; continue; }
          const imgPath = path.join(PORTFOLIO_ROOT, ...url.split('/'));
          if (!fs.existsSync(imgPath)) { skipped++; continue; }

          const parsed = path.parse(imgPath);
          if (parsed.name.endsWith('-thumb')) { skipped++; continue; }
          const thumbName = `${parsed.name}-thumb.webp`;
          const thumbPath = path.join(parsed.dir, thumbName);
          const thumbWebPath = url.replace(parsed.base, thumbName);

          try {
            await sharp(imgPath)
              .rotate()
              .resize(800, null, { withoutEnlargement: true })
              .webp({ quality: 75 })
              .toFile(thumbPath);
            if (typeof item === 'string') {
              project.gallery[i] = { url: item, thumbnail: thumbWebPath };
            } else {
              item.thumbnail = thumbWebPath;
            }
            generated++;
          } catch (err) {
            console.error(`Gallery thumb failed for ${project.title}[${i}]:`, err.message);
            skipped++;
          }
        }
      }
    }

    data.writeJSON('projects.json', projects);

    res.json({ success: true, generated, skipped });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const CMS_URL = `http://localhost:${PORT}`;

function openBrowser() {
  if (KEEP_ALIVE || process.env.CMS_NO_OPEN === '1') return;
  const cmd = process.platform === 'win32' ? `start "" "${CMS_URL}"`
    : process.platform === 'darwin' ? `open "${CMS_URL}"` : `xdg-open "${CMS_URL}"`;
  exec(cmd, (err) => { if (err) console.error('[launch] could not open the browser:', err.message); });
}

// With no console window, a startup failure would otherwise be silent.
function notifyUser(message) {
  console.error(message);
  if (KEEP_ALIVE || process.platform !== 'win32') return;
  const text = String(message).replace(/'/g, "''");
  execFile('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command',
    `Add-Type -AssemblyName PresentationFramework; [System.Windows.MessageBox]::Show('${text}', 'Portfolio CMS') | Out-Null`], () => {});
}

const server = app.listen(PORT, HOST, () => {
  console.log(`\n  Portfolio CMS running at ${CMS_URL}`);
  console.log(`  Preview:  ${CMS_URL}/preview\n`);
  openBrowser();
  scheduleExitCheck(NO_SESSION_STARTUP_MS);
});

server.on('error', async (err) => {
  if (err.code !== 'EADDRINUSE') {
    notifyUser(`Portfolio CMS could not start: ${err.message}`);
    return setTimeout(() => process.exit(1), 200);
  }
  // Already running? Then this launch just brings the CMS up in the browser.
  let running = false;
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/api/health`, { signal: AbortSignal.timeout(2000) });
    running = res.ok && (await res.json()).app === 'portfolio-cms';
  } catch (_) { /* not ours, or not answering */ }
  if (running) {
    console.log('[launch] CMS is already running — opening it.');
    openBrowser();
    return setTimeout(() => process.exit(0), 500);
  }
  notifyUser(`Portfolio CMS could not start: port ${PORT} is in use by another program. Close it (or an older CMS window) and launch again.`);
  setTimeout(() => process.exit(1), 5000);
});

process.on('unhandledRejection', (err) => {
  console.error('[server] unhandled rejection:', err);
});
