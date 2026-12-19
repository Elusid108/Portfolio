const fs = require('fs');
const path = require('path');
const { trackSlugChange } = require('./slug');

const DATA_DIR = path.join(__dirname, '..', 'data');

const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const BACKUPS_PER_FILE = 20;

// Backups of <name>.json are <name>.<timestamp>.json, so they sort oldest-first by name.
function backupsFor(filename) {
  if (!fs.existsSync(BACKUP_DIR)) return [];
  const base = path.basename(filename, '.json');
  const re = new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.\\d{8}T\\d{9}\\.json$`);
  return fs.readdirSync(BACKUP_DIR).filter((f) => re.test(f)).sort();
}

function readJSON(filename) {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return filename === 'projects.json' ? [] : {};
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (err) {
    // A damaged file (interrupted write, sync conflict) must never reach the
    // editor as "no projects": restore the newest backup that still parses.
    const backups = backupsFor(filename).reverse();
    for (const name of backups) {
      try {
        const restored = JSON.parse(fs.readFileSync(path.join(BACKUP_DIR, name), 'utf-8'));
        console.error(`[data] ${filename} is unreadable (${err.message}). Restored from backups/${name}.`);
        try { fs.copyFileSync(filePath, path.join(BACKUP_DIR, `${path.basename(filename, '.json')}.damaged-${Date.now()}.txt`)); } catch (_) { /* keep going */ }
        fs.copyFileSync(path.join(BACKUP_DIR, name), filePath);
        return restored;
      } catch (_) { /* try the next older backup */ }
    }
    throw new Error(`${filename} is unreadable and no usable backup exists: ${err.message}`);
  }
}

function backupStamp(offsetMs = 0) {
  return new Date(Date.now() + offsetMs).toISOString().replace(/[-:.Z]/g, '').replace(/^(\d{8})T(\d{9}).*$/, '$1T$2');
}

// Writes go to a temp file that is then renamed over the target, so a crash or a
// sync lock mid-write leaves the previous file intact. The previous contents are
// kept in data/backups/ (newest BACKUPS_PER_FILE per file).
function writeJSON(filename, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const filePath = path.join(DATA_DIR, filename);
  const json = JSON.stringify(data, null, 2);

  let previous = null;
  if (fs.existsSync(filePath)) {
    try { previous = fs.readFileSync(filePath, 'utf-8'); } catch (_) { /* unreadable: nothing to keep */ }
    if (previous === json) return;
  }
  // Keep a copy of every version written (and, the first time, of the file as it
  // was found), so the newest backup always equals the live file.
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const base = path.basename(filename, '.json');
    if (previous && backupsFor(filename).length === 0) {
      fs.writeFileSync(path.join(BACKUP_DIR, `${base}.${backupStamp(-1)}.json`), previous, 'utf-8');
    }
    fs.writeFileSync(path.join(BACKUP_DIR, `${base}.${backupStamp()}.json`), json, 'utf-8');
    const old = backupsFor(filename);
    for (const name of old.slice(0, Math.max(0, old.length - BACKUPS_PER_FILE))) {
      try { fs.unlinkSync(path.join(BACKUP_DIR, name)); } catch (_) { /* ignore */ }
    }
  } catch (err) {
    console.warn(`[data] could not back up ${filename}: ${err.message}`);
  }

  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, json, 'utf-8');
  let lastErr = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      fs.renameSync(tmpPath, filePath);
      return;
    } catch (err) {
      // EPERM/EBUSY: another program (sync client, antivirus) has the file open for a moment.
      lastErr = err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 60 * (attempt + 1));
    }
  }
  try { fs.unlinkSync(tmpPath); } catch (_) { /* ignore */ }
  throw new Error(`Could not save ${filename}: ${lastErr.message}`);
}

function normalizeOrder(projects) {
  let changed = false;
  const byCategory = {};
  projects.forEach(p => {
    (byCategory[p.category] = byCategory[p.category] || []).push(p);
  });

  Object.values(byCategory).forEach(group => {
    const withoutOrder = group.filter(p => typeof p.order !== 'number');
    if (withoutOrder.length === 0) return;

    changed = true;
    const withOrder = group.filter(p => typeof p.order === 'number');
    let next = withOrder.length ? Math.max(...withOrder.map(p => p.order)) + 1 : 0;

    withoutOrder.sort((a, b) => {
      const dateA = a.timestamp ? new Date(a.timestamp) : new Date(0);
      const dateB = b.timestamp ? new Date(b.timestamp) : new Date(0);
      return dateB - dateA;
    });
    withoutOrder.forEach(p => { p.order = next++; });
  });

  return changed;
}

function getProjects() {
  const projects = readJSON('projects.json');
  if (normalizeOrder(projects)) {
    writeJSON('projects.json', projects);
  }
  return projects;
}

function getSettings() {
  return readJSON('settings.json');
}

const SKILL_KEYS = ['skills_hardware','skills_lighting','skills_software','skills_fabrication','skills_systems'];

const CATEGORY_TO_SKILL_KEY = {
  Lighting:    'skills_lighting',
  Art:         'skills_fabrication',
  Fixtures:    'skills_hardware',
  Software:    'skills_software',
  Tooling:     'skills_fabrication',
  Systems:     'skills_systems',
  Sculpture:   'skills_fabrication',
  Circuits:    'skills_hardware',
  Apps:        'skills_software',
  Solutions:   'skills_fabrication',
  Integration: 'skills_systems'
};

function parseSkillsCSV(str) {
  return (str || '').split(',').map(s => s.trim()).filter(Boolean);
}

function allSkillsSet(settings) {
  const set = new Set();
  SKILL_KEYS.forEach(k => parseSkillsCSV(settings[k]).forEach(s => set.add(s)));
  return set;
}

function parseProjectHash(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith('#project/')) return null;
  try { return decodeURIComponent(trimmed.slice('#project/'.length)); }
  catch { return trimmed.slice('#project/'.length); }
}

function relatedUrlFor(id) {
  return '#project/' + encodeURIComponent(String(id));
}

function relatedPointsAt(entry, id) {
  return String(parseProjectHash(entry && entry.url) || '') === String(id);
}

function relatedTargetIds(related, selfId) {
  const ids = new Set();
  (related || []).forEach(r => {
    const id = parseProjectHash(r && r.url);
    if (id && String(id) !== String(selfId)) ids.add(String(id));
  });
  return ids;
}

function syncRelatedLinks(projects, saved, previousRelated) {
  const savedId = String(saved.id);
  const savedUrl = relatedUrlFor(saved.id);
  const newIds = relatedTargetIds(saved.related, savedId);
  const oldIds = relatedTargetIds(previousRelated, savedId);

  oldIds.forEach(id => {
    if (newIds.has(id)) return;
    const target = projects.find(p => String(p.id) === id);
    if (!target || !Array.isArray(target.related)) return;
    target.related = target.related.filter(r => !relatedPointsAt(r, savedId));
  });

  newIds.forEach(id => {
    const target = projects.find(p => String(p.id) === id);
    if (!target) return;
    target.related = Array.isArray(target.related) ? target.related : [];
    const existing = target.related.find(r => relatedPointsAt(r, savedId));
    if (existing) {
      existing.name = saved.title;
      existing.url = savedUrl;
    } else {
      target.related.push({ name: saved.title, url: savedUrl });
    }
  });

  projects.forEach(p => {
    if (String(p.id) === savedId) return;
    (p.related || []).forEach(r => {
      if (relatedPointsAt(r, savedId)) {
        r.name = saved.title;
        r.url = savedUrl;
      }
    });
  });
}

function saveProject(project) {
  const projects = getProjects();

  if (project.featured === true) {
    projects.forEach(p => {
      if (p.category === project.category && String(p.id) !== String(project.id)) {
        p.featured = false;
      }
    });
  }

  if (!project.timestamp) {
    project.timestamp = new Date().toISOString();
  }
  // Last edit, used for <lastmod> in the sitemap and dateModified in structured data.
  project.updatedAt = new Date().toISOString();

  if (!project.id) {
    project.id = Math.floor(Math.random() * 10000);
  }

  const existingIndex = projects.findIndex(p => String(p.id) === String(project.id));
  const previousRelated = existingIndex !== -1 ? (projects[existingIndex].related || []) : [];
  if (existingIndex !== -1) {
    const existing = projects[existingIndex];
    trackSlugChange(existing, project);
    if (project.category !== existing.category) {
      projects.forEach(p => {
        if (p.category === project.category && String(p.id) !== String(project.id)) {
          p.order = (p.order ?? 0) + 1;
        }
      });
      project.order = 0;
    } else {
      project.order = existing.order;
    }
    projects[existingIndex] = { ...existing, ...project, order: project.order };
  } else {
    projects.forEach(p => {
      if (p.category === project.category) {
        p.order = (p.order ?? 0) + 1;
      }
    });
    project.order = 0;
    projects.push(project);
  }

  const saved = projects.find(p => String(p.id) === String(project.id));
  syncRelatedLinks(projects, saved, previousRelated);

  writeJSON('projects.json', projects);

  // Auto-add new tags to the corresponding skills group
  const tags = Array.isArray(project.tags) ? project.tags : [];
  if (tags.length > 0) {
    const settings = getSettings();
    const existing = allSkillsSet(settings);
    const targetKey = CATEGORY_TO_SKILL_KEY[project.category] || 'skills_fabrication';
    let added = false;

    tags.forEach(tag => {
      if (!existing.has(tag)) {
        const current = parseSkillsCSV(settings[targetKey]);
        current.push(tag);
        settings[targetKey] = current.join(', ');
        existing.add(tag);
        added = true;
      }
    });

    if (added) writeJSON('settings.json', settings);
  }

  return { success: true, project };
}

function reorderProjects(items) {
  const projects = getProjects();
  const counters = {};
  (items || []).forEach(({ id, category }) => {
    const p = projects.find(pr => String(pr.id) === String(id));
    if (!p) return;
    p.category = category;
    counters[category] = (counters[category] || 0);
    p.order = counters[category]++;
  });
  writeJSON('projects.json', projects);
  return { success: true };
}

function deleteProject(id) {
  let projects = getProjects();
  projects = projects.filter(p => String(p.id) !== String(id));
  projects.forEach(p => {
    if (!Array.isArray(p.related) || p.related.length === 0) return;
    p.related = p.related.filter(r => !relatedPointsAt(r, id));
  });
  writeJSON('projects.json', projects);
  return { success: true };
}

function saveSettings(newSettings) {
  const oldSettings = getSettings();
  const oldSkills = allSkillsSet(oldSettings);
  const newSkills = allSkillsSet(newSettings);

  // Find skills that were removed
  const removed = new Set();
  oldSkills.forEach(s => { if (!newSkills.has(s)) removed.add(s); });

  // Cascade-delete removed skills from all project tags
  if (removed.size > 0) {
    const projects = getProjects();
    let changed = false;
    projects.forEach(p => {
      if (!Array.isArray(p.tags) || p.tags.length === 0) return;
      const filtered = p.tags.filter(t => !removed.has(t));
      if (filtered.length !== p.tags.length) {
        p.tags = filtered;
        changed = true;
      }
    });
    if (changed) writeJSON('projects.json', projects);
  }

  writeJSON('settings.json', newSettings);
  return { success: true };
}

const TASK_STATUSES = new Set(['todo', 'in-progress', 'blocked', 'done']);

function newTaskId() {
  return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeTaskItem(raw, withSubs) {
  const status = TASK_STATUSES.has(raw?.status) ? raw.status : 'todo';
  const item = {
    id: String(raw?.id || '').trim() || newTaskId(),
    title: String(raw?.title || '').trim(),
    status,
    description: String(raw?.description ?? ''),
    notes: String(raw?.notes ?? ''),
    order: typeof raw?.order === 'number' && Number.isFinite(raw.order) ? raw.order : 0
  };
  if (withSubs) {
    const subs = Array.isArray(raw?.subtasks) ? raw.subtasks : [];
    item.subtasks = subs.map((s, i) => {
      const n = normalizeTaskItem(s, false);
      n.order = i;
      return n;
    });
  }
  return item;
}

function getTasks() {
  const raw = readJSON('tasks.json');
  const list = Array.isArray(raw?.tasks) ? raw.tasks : (Array.isArray(raw) ? raw : []);
  const tasks = list.map((t, i) => {
    const n = normalizeTaskItem(t, true);
    n.order = i;
    return n;
  });
  return { tasks };
}

function saveTasks(payload) {
  const list = Array.isArray(payload?.tasks) ? payload.tasks : [];
  const tasks = list.map((t, i) => {
    const n = normalizeTaskItem(t, true);
    n.order = i;
    return n;
  });
  writeJSON('tasks.json', { tasks });
  return { success: true, tasks };
}

module.exports = { readJSON, getProjects, getSettings, saveProject, deleteProject, saveSettings, reorderProjects, writeJSON, getTasks, saveTasks };
