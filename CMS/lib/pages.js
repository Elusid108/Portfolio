// Static, crawlable pages written at publish time:
//
//   projects/<slug>/index.html   one readable page per published project (no JS
//                                needed): story, specs, gallery, downloads, links
//   projects/<old-slug>/         forwarding page for each renamed slug
//   sitemap.xml, robots.txt, 404.html, favicon.svg / favicon-32.png / apple-touch-icon.png
//
// The single-page site (index.html) stays the interactive experience; these pages
// are what search engines index and what shared links open. Tailwind classes used
// here are compiled into the shared site stylesheet (lib/build.js scans this file).

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const share = require('./share');
const { PRELOAD_FONT } = require('./build');

const UP = '../../'; // projects/<slug>/ -> site root

// Set per build by writeProjectPages(): absolute URL for a media path when media
// is served from a media repo, or null to keep it relative to the site.
let resolveMedia = () => null;

const { escapeHtml: esc, stripHtml, truncate, siteConfig } = share;

// Site-relative media path ("media/Art/X/a b.webp") -> URL usable from a project page.
function mediaHref(p, up = UP) {
  if (!p) return '';
  if (/^(https?:|mailto:|data:)/i.test(p)) return p;
  const clean = String(p).replace(/^\/+/, '');
  return resolveMedia(clean) || up + encodeURI(clean);
}

// Absolute URL of a media file (structured data, Markdown, llms.txt).
function mediaAbs(p, site) {
  if (!p) return '';
  if (/^https?:/i.test(p)) return p;
  const clean = String(p).replace(/^\/+/, '');
  return resolveMedia(clean) || `${site.url}/${encodeURI(clean)}`;
}

// Homepage sections, in display order (same ids / labels as the interactive site).
const SECTIONS = [
  { id: 'lighting', category: 'Lighting', title: 'Lighting', subtitle: 'Lighting Design' },
  { id: 'art', category: 'Art', title: 'Art', subtitle: 'Sculpture & Form' },
  { id: 'fixtures', category: 'Fixtures', title: 'Fixtures', subtitle: 'Custom Fixtures' },
  { id: 'software', category: 'Software', title: 'Software', subtitle: 'Applications' },
  { id: 'tooling', category: 'Tooling', title: 'Tooling', subtitle: 'Tools & Repair' },
  { id: 'systems', category: 'Systems', title: 'Systems', subtitle: 'Show Control' }
];
const SKILL_GROUPS = [
  ['skills_hardware', 'Hardware & Electronics'],
  ['skills_lighting', 'Lighting & Show Control'],
  ['skills_software', 'Software & Automation'],
  ['skills_fabrication', 'Fabrication & R&D'],
  ['skills_systems', 'Systems Integration']
];
const csv = (value) => String(value || '').split(',').map((s) => s.trim()).filter(Boolean);
const sectionFor = (category) => SECTIONS.find((s) => s.category === category) || null;
const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const isoDate = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toISOString() : '';
};
const isImageUrl = (url) => /\.(webp|jpe?g|png|gif|avif)$/i.test(String(url || '').split('?')[0]);

// What a gallery image shows, for screen readers, image search and AI agents:
// authored alt text, else the caption, else a description built from the project.
function galleryAlt(item, index, total, project) {
  const authored = typeof item === 'object' && item ? (item.alt || item.caption || '') : '';
  if (authored) return authored;
  return `${project.title} — ${project.category || 'portfolio'} project, image ${index + 1} of ${total}`;
}

function externalHref(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (/^(https?:|mailto:)/i.test(u)) return u;
  if (/^[a-z]+\//i.test(u) && !u.includes('://')) return mediaHref(u); // media/...
  return `https://${u}`;
}

function projectPath(project) {
  return `projects/${project.slug}/`;
}

function projectUrl(settings, project) {
  return `${siteConfig(settings).url}/${projectPath(project)}`;
}

// Same idea as demoteHeadings() in the template: authored headings start at `start`.
function demoteHeadings(html, start) {
  const source = String(html || '');
  const present = [...source.matchAll(/<h([1-6])\b/gi)].map((m) => parseInt(m[1], 10));
  if (!present.length) return source;
  const shallowest = Math.min(...present);
  return source.replace(/<(\/?)h([1-6])([^>]*)>/gi, (m, slash, lvl, attrs) => {
    const original = parseInt(lvl, 10);
    const level = Math.min(6, start + original - shallowest);
    if (slash) return `</h${level}>`;
    const cls = `rt-h${original}`;
    const withClass = /class\s*=\s*"/i.test(attrs)
      ? attrs.replace(/class\s*=\s*"([^"]*)"/i, (x, c) => `class="${c} ${cls}"`)
      : `${attrs} class="${cls}"`;
    return `<h${level}${withClass}>`;
  });
}

// Media paths inside authored rich text are site-relative too.
function rebaseRichText(html, up = UP) {
  return String(html || '').replace(/(\s(?:src|href)=")(media\/[^"]+)"/gi, (m, attr, p) => `${attr}${mediaHref(p, up)}"`);
}

const mediaUrl = (item) => (typeof item === 'string' ? item : item?.url || '');
const youTubeId = (url) => {
  const m = String(url || '').match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/);
  return m && m[2].length === 11 ? m[2] : null;
};

function galleryItemHtml(item, index, total, project) {
  const url = mediaUrl(item);
  const caption = typeof item === 'object' && item?.caption ? item.caption : '';
  const thumb = typeof item === 'object' ? item?.thumbnail || item?.poster || '' : '';
  const label = galleryAlt(item, index, total, project);
  const figcaption = caption ? `<figcaption class="px-3 py-2 text-sm text-zinc-400">${esc(caption)}</figcaption>` : '';
  const yt = youTubeId(url);

  if (yt) {
    return `<figure class="rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900">
          <a href="https://www.youtube.com/watch?v=${esc(yt)}" class="block aspect-video relative" target="_blank" rel="noopener noreferrer">
            <img src="https://img.youtube.com/vi/${esc(yt)}/hqdefault.jpg" alt="${esc(label)} (YouTube video)" loading="lazy" decoding="async" class="w-full h-full object-cover">
            <span class="absolute inset-0 flex items-center justify-center"><span class="px-3 py-1 rounded-full bg-red-600 text-white text-sm font-bold">▶ YouTube</span></span>
          </a>${figcaption}
        </figure>`;
  }
  if ((typeof item === 'object' && item?.type === 'model') || /\.glb$/i.test(url)) {
    return `<figure class="rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900">
          <a href="${UP}#project/${encodeURIComponent(project.id)}" class="block aspect-video relative">
            ${thumb ? `<img src="${mediaHref(thumb)}" alt="${esc(label)} (3D model preview)" loading="lazy" decoding="async" class="w-full h-full object-cover">` : ''}
            <span class="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/70 text-xs font-mono text-zinc-200">3D · open in viewer</span>
          </a>${figcaption}
        </figure>`;
  }
  if (/\.(mp4|webm|mov|m4v)$/i.test(url.split('?')[0])) {
    const poster = typeof item === 'object' ? item?.poster || item?.thumbnail || '' : '';
    return `<figure class="rounded-lg overflow-hidden border border-zinc-800 bg-black">
          <video controls playsinline preload="none" class="w-full aspect-video bg-black"${poster ? ` poster="${mediaHref(poster)}"` : ''} aria-label="${esc(label)}">
            <source src="${mediaHref(url)}" type="video/mp4">
          </video>${figcaption}
        </figure>`;
  }
  return `<figure class="rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900">
          <a href="${mediaHref(url)}" class="block aspect-video">
            <img src="${mediaHref(thumb || url)}" alt="${esc(label)}" loading="lazy" decoding="async" class="w-full h-full object-cover">
          </a>${figcaption}
        </figure>`;
}

function fileExt(url) {
  return String(url || '').split('?')[0].split('.').pop().slice(0, 4).toUpperCase();
}

function downloadsHtml(project) {
  const files = (project.files || []).filter((f) => mediaUrl(f));
  if (!files.length) return '';
  const items = files.map((f, i) => {
    const url = mediaUrl(f);
    const name = typeof f === 'string' ? `File ${i + 1}` : f.name || `File ${i + 1}`;
    const desc = typeof f === 'object' ? f.description : '';
    const license = typeof f === 'object' ? f.license : '';
    return `<li class="rounded-lg bg-zinc-800/60 border border-zinc-800 p-4">
            <a href="${externalHref(url)}" download class="flex items-center justify-between gap-3 font-bold text-white hover:text-cyan-300">
              <span class="break-words">${esc(name)}</span>
              <span class="shrink-0 text-xs font-mono text-cyan-400">${esc(fileExt(url))} ↓</span>
            </a>
            ${desc ? `<p class="mt-2 text-sm text-zinc-400 leading-relaxed">${esc(desc)}</p>` : ''}
            ${license ? `<p class="mt-1 text-sm text-zinc-400"><span class="font-semibold text-zinc-300">License:</span> ${esc(license)}</p>` : ''}
          </li>`;
  });
  return panel('Downloads', `<ul class="space-y-3">${items.join('\n')}</ul>`);
}

function actionsHtml(project) {
  const links = [
    [project.websiteLink, 'Visit website', 'bg-blue-600 hover:bg-blue-500'],
    [project.launchLink, 'Launch app', 'bg-purple-600 hover:bg-purple-500'],
    [project.shopLink, 'Buy kit', 'bg-cyan-600 hover:bg-cyan-500'],
    [project.githubLink, 'View code on GitHub', 'bg-zinc-800 hover:bg-zinc-700 border border-zinc-700']
  ].filter(([url]) => url);
  if (!links.length) return '';
  return panel('Links', `<div class="space-y-3">${links.map(([url, label, cls]) =>
    `<a href="${esc(externalHref(url))}" target="_blank" rel="noopener noreferrer" class="block w-full text-center py-3 rounded-lg text-white font-medium ${cls}">${esc(label)}</a>`
  ).join('\n')}</div>`);
}

function relatedHtml(project, bySiteId) {
  const rows = (project.related || []).map((r) => {
    if (!r || !r.url) return '';
    if (r.url.startsWith('#project/')) {
      let id = r.url.slice('#project/'.length);
      try { id = decodeURIComponent(id); } catch (_) { /* keep raw */ }
      const target = bySiteId.get(String(id));
      if (!target) return '';
      return `<li><a href="${UP}${projectPath(target)}" class="block rounded-lg bg-zinc-800/60 hover:bg-zinc-800 p-3 text-white font-semibold">${esc(target.title)} →</a></li>`;
    }
    return `<li><a href="${esc(externalHref(r.url))}" target="_blank" rel="noopener noreferrer" class="block rounded-lg bg-zinc-800/60 hover:bg-zinc-800 p-3 text-white font-semibold">${esc(r.name || r.url)} ↗</a></li>`;
  }).filter(Boolean);
  return rows.length ? panel('Related', `<ul class="space-y-2">${rows.join('\n')}</ul>`) : '';
}

function panel(title, body) {
  return `<section class="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
          <h2 class="text-sm font-bold text-zinc-400 uppercase tracking-widest mb-4">${esc(title)}</h2>
          ${body}
        </section>`;
}

const ldString = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

function personLd(site, settings) {
  const skills = SKILL_GROUPS.flatMap(([key]) => csv(settings[key]));
  const sameAs = [settings.linkedin, settings.github, settings.instagram]
    .map((u) => String(u || '').trim().replace(/#$/, '')).filter((u) => /^https?:\/\//i.test(u));
  return {
    '@type': 'Person',
    '@id': `${site.url}/#person`,
    name: site.person,
    jobTitle: site.role || undefined,
    description: truncate(stripHtml(settings.about_text) || site.description, 500),
    url: `${site.url}/`,
    image: settings.about_headshot ? mediaAbs(settings.about_headshot, site) : undefined,
    email: settings.email ? `mailto:${settings.email}` : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    knowsAbout: skills.length ? skills : undefined
  };
}

function jsonLd(project, settings, description, image) {
  const site = siteConfig(settings);
  const url = projectUrl(settings, project);
  const section = sectionFor(project.category);
  const images = [image, ...(project.gallery || []).map(mediaUrl).filter(isImageUrl).slice(0, 6).map((u) => mediaAbs(u, site))].filter(Boolean);
  const crumbs = [
    { name: site.title, item: `${site.url}/` },
    section ? { name: section.title, item: `${site.url}/#${section.id}` } : null,
    { name: project.title, item: url }
  ].filter(Boolean);
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': `${url}#project`,
        name: project.title,
        headline: project.title,
        description,
        url,
        genre: project.category,
        keywords: (project.tags || []).join(', ') || undefined,
        image: images.length ? images : undefined,
        datePublished: isoDate(project.timestamp) || undefined,
        dateModified: isoDate(project.updatedAt || project.timestamp) || undefined,
        creativeWorkStatus: project.wip ? 'Work in progress' : undefined,
        author: { '@type': 'Person', '@id': `${site.url}/#person`, name: site.person, url: `${site.url}/` },
        isPartOf: { '@type': 'WebSite', '@id': `${site.url}/#website`, name: site.title, url: `${site.url}/` }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item }))
      }
    ]
  };
  return ldString(data);
}

// Structured data for the homepage: who Chris is, the site, and every project.
function homeJsonLd(projects, settings) {
  const site = siteConfig(settings);
  const listed = SECTIONS.flatMap((s) => projects.filter((p) => p.category === s.category && p.slug).sort(byOrder));
  return ldString({
    '@context': 'https://schema.org',
    '@graph': [
      personLd(site, settings),
      {
        '@type': 'WebSite',
        '@id': `${site.url}/#website`,
        name: site.title,
        description: site.description,
        url: `${site.url}/`,
        inLanguage: 'en',
        author: { '@id': `${site.url}/#person` }
      },
      {
        '@type': 'ItemList',
        name: `Projects by ${site.person}`,
        numberOfItems: listed.length,
        itemListElement: listed.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.title,
          url: projectUrl(settings, p)
        }))
      }
    ]
  });
}

// --- Homepage content that needs no JavaScript ---------------------------------
// Injected inside <div id="root">. React replaces it when the app starts, so
// visitors get the interactive site; crawlers, AI agents and anything that does
// not run scripts get the same content as real headings, text and links.
function homeStaticHtml(projects, settings) {
  const site = siteConfig(settings);
  const href = (p) => mediaHref(p, '');
  const ext = (u) => esc(externalHref(u));

  const card = (p) => {
    const thumb = p.thumbnail || p.imageThumb || p.image || '';
    return `<li class="rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 flex flex-col">
            ${thumb ? `<img src="${href(thumb)}" alt="" loading="lazy" decoding="async" class="w-full aspect-video object-cover">` : ''}
            <div class="p-5">
              <h3 class="text-xl font-bold mb-2 text-white"><a href="${projectPath(p)}">${esc(p.title)}</a></h3>
              <p class="text-zinc-400 text-sm leading-relaxed">${esc(truncate(stripHtml(p.description), 240))}</p>
            </div>
          </li>`;
  };

  const sections = SECTIONS.map((s) => {
    const list = projects.filter((p) => p.category === s.category && p.slug).sort(byOrder);
    if (!list.length) return '';
    return `<section id="${s.id}" class="py-20 border-t border-zinc-900">
        <div class="container mx-auto px-6">
          <p class="text-sm font-mono uppercase tracking-widest text-cyan-400 mb-2">${esc(s.subtitle)}</p>
          <h2 class="text-3xl md:text-4xl font-bold mb-10">${esc(s.title)}</h2>
          <ul class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${list.map(card).join('\n          ')}
          </ul>
        </div>
      </section>`;
  }).join('\n      ');

  const skills = SKILL_GROUPS.map(([key, label]) => {
    const tags = csv(settings[key]);
    return tags.length ? `<div><h3 class="text-xs font-semibold tracking-widest text-zinc-400 uppercase mb-2">${esc(label)}</h3><p class="text-sm text-zinc-300">${tags.map(esc).join(', ')}</p></div>` : '';
  }).join('\n            ');

  const contact = [
    settings.email ? `<li><a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></li>` : '',
    settings.linkedin ? `<li><a href="${ext(settings.linkedin)}" rel="me noopener">LinkedIn</a></li>` : '',
    settings.github ? `<li><a href="${ext(settings.github)}" rel="me noopener">GitHub</a></li>` : '',
    settings.instagram ? `<li><a href="${ext(settings.instagram)}" rel="me noopener">Instagram</a></li>` : '',
    settings.resume_url ? `<li><a href="${ext(settings.resume_url)}">Resume</a></li>` : '',
    settings.shop_url ? `<li><a href="${ext(settings.shop_url)}">Shop</a></li>` : ''
  ].filter(Boolean).join('\n            ');

  return `<div id="static-home" class="min-h-screen bg-zinc-950 text-zinc-200">
    <header class="glass-panel">
      <nav aria-label="Main" class="container mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <a href="./" class="font-bold text-xl tracking-tighter">${esc(site.title)}</a>
        <ul class="flex flex-wrap gap-6 text-xs font-medium uppercase tracking-wide text-zinc-400">
          ${SECTIONS.map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join('')}
          <li><a href="#about">About</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>
      </nav>
    </header>
    <main id="main-content">
      <section class="container mx-auto px-6 pt-24 pb-12 space-y-6">
        <h1 class="text-5xl md:text-7xl font-extrabold tracking-tight leading-tight">${esc(site.title)}</h1>
        <p class="text-sm font-semibold tracking-widest text-cyan-400 uppercase leading-relaxed">${esc(site.person)} — ${esc(site.role)}</p>
        <p class="text-zinc-400 text-lg max-w-lg leading-relaxed">${esc(site.description)}</p>
      </section>
      ${sections}
      <section id="about" class="py-20 border-t border-zinc-900">
        <div class="container mx-auto px-6">
          <h2 class="text-3xl md:text-4xl font-bold mb-10">About ${esc(site.person)}</h2>
          <div class="flex flex-col md:flex-row gap-12 items-start">
            ${settings.about_headshot ? `<img src="${href(settings.about_headshot)}" alt="${esc(settings.about_headshot_alt || `Headshot of ${site.person}`)}" loading="lazy" decoding="async" class="w-full md:w-1/3 aspect-square object-cover rounded-2xl border border-zinc-700">` : ''}
            <div class="w-full md:w-2/3 space-y-6 text-zinc-300 text-lg leading-relaxed rich-text">
              ${rebaseRichText(demoteHeadings(settings.about_text || '', 3), '')}
              ${skills}
            </div>
          </div>
        </div>
      </section>
      <section id="contact" class="py-20 border-t border-zinc-900">
        <div class="container mx-auto px-6">
          <h2 class="text-3xl md:text-4xl font-bold mb-6">Contact</h2>
          <ul class="space-y-2 text-cyan-400 font-semibold">
            ${contact}
          </ul>
        </div>
      </section>
    </main>
  </div>`;
}

// --- Markdown for AI agents ------------------------------------------------------

function htmlToMarkdown(html, up = UP) {
  let s = rebaseRichText(String(html || ''), up);
  s = s.replace(/\r/g, '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (m, l, t) => `\n\n${'#'.repeat(Math.min(6, Number(l) + 2))} ${t.trim()}\n\n`)
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, t, x) => (x.trim() ? `**${x.trim()}**` : ''))
    .replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, t, x) => (x.trim() ? `*${x.trim()}*` : ''))
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (m, h, x) => `[${x.replace(/<[^>]+>/g, '').trim()}](${h})`)
    .replace(/<img\b[^>]*src="([^"]*)"[^>]*>/gi, (m, src) => `![](${src})`)
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (m, x) => `\n- ${x.trim()}`)
    .replace(/<br\s*\/?>/gi, '  \n')
    .replace(/<\/(p|div|ul|ol|blockquote|tr|table)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+\n/g, (m) => (m.startsWith('  ') ? '  \n' : '\n'))
    .replace(/\n{3,}/g, '\n\n');
  return s.trim();
}

function projectMarkdown(project, settings, bySiteId) {
  const site = siteConfig(settings);
  const url = projectUrl(settings, project);
  const section = sectionFor(project.category);
  const out = [`# ${project.title}`, ''];
  const short = stripHtml(project.description);
  if (short) out.push(`> ${short}`, '');
  out.push(`- Project by: ${site.person} (${site.url}/)`);
  out.push(`- Category: ${section ? section.title : project.category || ''}`);
  if ((project.tags || []).length) out.push(`- Skills and tools: ${project.tags.join(', ')}`);
  if (project.wip) out.push('- Status: work in progress');
  out.push(`- Page: ${url}`, '');
  if (project.longDescription) out.push('## About the project', '', htmlToMarkdown(project.longDescription), '');
  if (project.specs) out.push('## Specifications', '', htmlToMarkdown(project.specs), '');

  const links = [
    [project.websiteLink, 'Website'], [project.launchLink, 'Launch the app'],
    [project.shopLink, 'Buy the kit'], [project.githubLink, 'Source code on GitHub']
  ].filter(([u]) => u);
  if (links.length) out.push('## Links', '', ...links.map(([u, label]) => `- [${label}](${externalHref(u).replace(/^\.\.\/\.\.\//, `${site.url}/`)})`), '');

  const files = (project.files || []).filter((f) => mediaUrl(f));
  if (files.length) {
    out.push('## Downloads', '');
    files.forEach((f, i) => {
      const name = typeof f === 'string' ? `File ${i + 1}` : f.name || `File ${i + 1}`;
      const extra = [typeof f === 'object' && f.description, typeof f === 'object' && f.license && `License: ${f.license}`].filter(Boolean).join(' ');
      out.push(`- [${name}](${mediaAbs(mediaUrl(f), site)})${extra ? `: ${extra}` : ''}`);
    });
    out.push('');
  }

  const gallery = (project.gallery || []).filter((g) => mediaUrl(g));
  if (gallery.length) {
    out.push('## Gallery', '');
    gallery.forEach((g, i) => {
      const u = mediaUrl(g);
      const label = galleryAlt(g, i, gallery.length, project);
      const yt = youTubeId(u);
      if (yt) out.push(`- Video: [${label}](https://www.youtube.com/watch?v=${yt})`);
      else if (isImageUrl(u)) out.push(`- Image: [${label}](${mediaAbs(u, site)})`);
      else if (/\.glb$/i.test(u)) out.push(`- 3D model: ${label} (viewable at ${site.url}/#project/${encodeURIComponent(project.id)})`);
      else out.push(`- Video: [${label}](${mediaAbs(u, site)})`);
    });
    out.push('');
  }

  const related = (project.related || []).map((r) => {
    if (!r || !r.url) return '';
    if (r.url.startsWith('#project/')) {
      let id = r.url.slice('#project/'.length);
      try { id = decodeURIComponent(id); } catch (_) { /* keep raw */ }
      const target = bySiteId.get(String(id));
      return target ? `- [${target.title}](${projectUrl(settings, target)})` : '';
    }
    return `- [${r.name || r.url}](${externalHref(r.url)})`;
  }).filter(Boolean);
  if (related.length) out.push('## Related projects', '', ...related, '');

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

// llms.txt (https://llmstxt.org): a short, link-rich map of the site for AI agents.
function llmsTxt(projects, settings) {
  const site = siteConfig(settings);
  const out = [`# ${site.title}`, '', `> ${site.person} — ${site.description}`, ''];
  const about = stripHtml(settings.about_text);
  if (about) out.push(about, '');
  const skills = SKILL_GROUPS.map(([key, label]) => [label, csv(settings[key])]).filter(([, t]) => t.length);
  if (skills.length) out.push('Skills:', '', ...skills.map(([label, tags]) => `- ${label}: ${tags.join(', ')}`), '');
  out.push(`Each project below links to a plain-Markdown version of its page. The same pages exist as HTML at the URL without "index.md". Everything in one file: ${site.url}/llms-full.txt`, '');
  for (const s of SECTIONS) {
    const list = projects.filter((p) => p.category === s.category && p.slug).sort(byOrder);
    if (!list.length) continue;
    out.push(`## ${s.title} (${s.subtitle})`, '');
    for (const p of list) out.push(`- [${p.title}](${projectUrl(settings, p)}index.md): ${truncate(stripHtml(p.description), 220)}`);
    out.push('');
  }
  const contact = [
    settings.email && `- Email: ${settings.email}`,
    settings.linkedin && `- [LinkedIn](${externalHref(settings.linkedin)})`,
    settings.github && `- [GitHub](${externalHref(settings.github)})`,
    settings.instagram && `- [Instagram](${externalHref(settings.instagram)})`,
    settings.resume_url && `- [Resume](${externalHref(settings.resume_url).replace(/^\.\.\/\.\.\//, `${site.url}/`)})`
  ].filter(Boolean);
  if (contact.length) out.push('## Contact', '', ...contact, '');
  return out.join('\n').trim() + '\n';
}

function projectPageHtml(project, settings, ctx) {
  const site = siteConfig(settings);
  const description = truncate(stripHtml(project.description) || stripHtml(project.longDescription) || site.description, 200);
  const cardImage = share.cardExists(project.id) ? `${site.url}/${share.cardWebPath(project.id)}` : '';
  const pageUrl = projectUrl(settings, project);
  const banner = project.imageThumb || project.image || project.thumbnail || '';
  const bannerFull = project.image || project.thumbnail || '';
  const gallery = (project.gallery || []).filter((g) => mediaUrl(g));
  const section = sectionFor(project.category);
  const badges = [
    project.featured ? '<span class="px-2 py-1 bg-cyan-600 text-xs font-mono rounded uppercase text-white">Featured</span>' : '',
    project.wip ? '<span class="px-2 py-1 bg-purple-600 text-xs font-mono rounded uppercase text-white">Work in progress</span>' : ''
  ].join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(project.title)} | ${esc(site.title)}</title>
    ${share.metaBlock({ url: pageUrl, title: project.title || 'Project', description, image: cardImage, imageAlt: project.title, type: 'article', siteName: site.title })}
    <link rel="icon" href="${UP}favicon.svg" type="image/svg+xml">
    <link rel="icon" href="${UP}favicon-32.png" sizes="32x32" type="image/png">
    <link rel="apple-touch-icon" href="${UP}apple-touch-icon.png">
    <link rel="preload" as="font" type="font/woff2" href="${UP}${PRELOAD_FONT}" crossorigin>
    <link rel="stylesheet" href="${UP}${ctx.cssPath}">
    <link rel="alternate" type="text/markdown" href="index.md" title="${esc(project.title)} (Markdown)">
    <script type="application/ld+json">${jsonLd(project, settings, description, cardImage || mediaAbs(bannerFull, site))}</script>${ctx.headEnd ? `\n    ${ctx.headEnd}` : ''}
</head>
<body class="bg-zinc-950 text-zinc-200">
    <a href="#main-content" class="skip-link">Skip to main content</a>
    <header class="glass-panel sticky top-0 z-50">
        <nav aria-label="Main" class="container mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <a href="${UP}" class="font-bold text-lg tracking-tight text-white">${esc(site.title)}</a>
            <a href="${UP}#project/${encodeURIComponent(project.id)}" class="text-sm font-semibold text-cyan-400 hover:text-cyan-300">Open in interactive portfolio →</a>
        </nav>
    </header>
    <main id="main-content">
        <div class="relative h-64 md:h-96 w-full overflow-hidden bg-zinc-900">
            ${banner ? `<img src="${mediaHref(banner)}"${project.imageThumb && bannerFull ? ` srcset="${mediaHref(project.imageThumb)} 800w, ${mediaHref(bannerFull)} 1600w" sizes="100vw"` : ''} alt="${esc(project.title)}" fetchpriority="high" class="w-full h-full object-cover">` : ''}
            <div class="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent"></div>
            <div class="absolute bottom-6 left-0 right-0">
                <div class="container mx-auto px-6">
                    ${badges ? `<div class="mb-3 flex gap-2">${badges}</div>` : ''}
                    <nav aria-label="Breadcrumb" class="text-sm font-mono uppercase tracking-widest text-cyan-400 mb-2">
                        <a href="${UP}" class="hover:text-cyan-300">Home</a>
                        <span aria-hidden="true" class="text-zinc-500"> / </span>
                        ${section ? `<a href="${UP}#${section.id}" class="hover:text-cyan-300">${esc(section.title)}</a>` : esc(project.category || '')}
                    </nav>
                    <h1 class="text-3xl md:text-5xl font-bold text-white">${esc(project.title)}</h1>
                </div>
            </div>
        </div>
        <div class="container mx-auto px-6 py-10 grid gap-10 md:grid-cols-3">
            <article class="md:col-span-2 space-y-10 min-w-0">
                ${project.description ? `<div class="text-xl text-zinc-300 leading-relaxed rich-text">${rebaseRichText(demoteHeadings(project.description, 2))}</div>` : ''}
                ${project.longDescription ? `<section>
                    <h2 class="text-2xl font-bold text-white mb-4">About the project</h2>
                    <div class="text-zinc-300 text-lg leading-relaxed break-words rich-text">${rebaseRichText(demoteHeadings(project.longDescription, 3))}</div>
                </section>` : ''}
                ${(project.tags || []).length ? `<ul class="flex flex-wrap gap-2" aria-label="Skills and tools">${project.tags.map((t) =>
                  `<li class="text-xs font-mono px-2 py-1 bg-zinc-800 text-cyan-400 border border-cyan-500/30 rounded uppercase tracking-wider">${esc(t)}</li>`).join('')}</ul>` : ''}
                ${gallery.length ? `<section>
                    <h2 class="text-2xl font-bold text-white mb-4">Gallery</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${gallery.map((g, i) => galleryItemHtml(g, i, gallery.length, project)).join('\n        ')}
                    </div>
                </section>` : ''}
            </article>
            <aside class="space-y-6 min-w-0">
                ${project.specs ? panel('Specifications', `<div class="rich-text specs-rich-text text-zinc-300 text-sm leading-relaxed">${rebaseRichText(demoteHeadings(project.specs, 3))}</div>`) : ''}
                ${actionsHtml(project)}
                ${downloadsHtml(project)}
                ${relatedHtml(project, ctx.bySiteId)}
            </aside>
        </div>
    </main>
    <footer class="border-t border-zinc-900 py-10">
        <div class="container mx-auto px-6 flex flex-col md:flex-row gap-4 justify-between text-sm text-zinc-400">
            <a href="${UP}" class="hover:text-white">← All projects</a>
            <span class="font-mono">&copy; ${new Date().getFullYear()} ${esc(site.title)}</span>
        </div>
    </footer>${ctx.bodyEnd ? `\n    ${ctx.bodyEnd}` : ''}
</body>
</html>
`;
}

function redirectPageHtml(target, title) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>${esc(title)}</title>
    <link rel="canonical" href="${esc(target)}">
    <meta name="robots" content="noindex, follow">
    <meta http-equiv="refresh" content="0; url=${esc(target)}">
    <script>location.replace(${JSON.stringify(target).replace(/</g, '\\u003c')});</script>
</head>
<body><p><a href="${esc(target)}">${esc(title)}</a></p></body>
</html>
`;
}

// Only rewrite a file when its bytes change (keeps git history and OneDrive quiet).
function writeIfChanged(abs, content) {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  if (fs.existsSync(abs) && fs.readFileSync(abs, 'utf-8') === content) return false;
  fs.writeFileSync(abs, content, 'utf-8');
  return true;
}

function writeProjectPages(projects, settings, { cssPath, outRoot, mediaUrl, bodyEnd = '', headEnd = '' }) {
  const PROJECTS_DIR = path.join(outRoot, 'projects');
  resolveMedia = mediaUrl || (() => null);
  const bySiteId = new Map(projects.map((p) => [String(p.id), p]));
  const keep = new Set();
  let written = 0;
  for (const project of projects) {
    if (!project.slug) continue;
    keep.add(project.slug);
    if (writeIfChanged(path.join(PROJECTS_DIR, project.slug, 'index.html'), projectPageHtml(project, settings, { cssPath, bySiteId, bodyEnd, headEnd }))) written++;
    writeIfChanged(path.join(PROJECTS_DIR, project.slug, 'index.md'), projectMarkdown(project, settings, bySiteId));
    for (const old of Array.isArray(project.slugHistory) ? project.slugHistory : []) {
      if (!old || keep.has(old) || bySiteId.has(old)) continue;
      keep.add(old);
      writeIfChanged(path.join(PROJECTS_DIR, old, 'index.html'), redirectPageHtml(`../${project.slug}/`, project.title));
    }
  }
  let removed = 0;
  if (fs.existsSync(PROJECTS_DIR)) {
    for (const entry of fs.readdirSync(PROJECTS_DIR)) {
      if (keep.has(entry)) continue;
      fs.rmSync(path.join(PROJECTS_DIR, entry), { recursive: true, force: true });
      removed++;
    }
  }
  return { written, removed, total: keep.size };
}

function writeSeoFiles(projects, settings, { outRoot }) {
  const PORTFOLIO_ROOT = outRoot;
  const site = siteConfig(settings);
  const listed = projects.filter((p) => p.slug);
  const stamp = (p) => isoDate(p.updatedAt || p.timestamp).slice(0, 10);
  const newest = listed.map(stamp).filter(Boolean).sort().pop() || '';
  const urls = [[`${site.url}/`, newest], ...listed.map((p) => [projectUrl(settings, p), stamp(p)])];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, mod]) => `  <url><loc>${esc(u)}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  const bySiteId = new Map(projects.map((p) => [String(p.id), p]));
  writeIfChanged(path.join(PORTFOLIO_ROOT, 'llms.txt'), llmsTxt(listed, settings));
  writeIfChanged(path.join(PORTFOLIO_ROOT, 'llms-full.txt'),
    [llmsTxt(listed, settings), ...SECTIONS.flatMap((s) => listed.filter((p) => p.category === s.category).sort(byOrder))
      .map((p) => projectMarkdown(p, settings, bySiteId))].join('\n---\n\n'));
  writeIfChanged(path.join(PORTFOLIO_ROOT, 'sitemap.xml'), sitemap);
  writeIfChanged(path.join(PORTFOLIO_ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
  writeIfChanged(path.join(PORTFOLIO_ROOT, '404.html'), notFoundHtml(site));
}

function notFoundHtml(site) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Page not found | ${esc(site.title)}</title>
    <meta name="robots" content="noindex">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <style>
        body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#09090b;color:#e4e4e7;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;padding:24px}
        h1{font-size:28px;margin:0 0 8px;color:#fff}
        p{color:#a1a1aa;line-height:1.5;margin:0 0 24px}
        a{display:inline-block;padding:12px 20px;border-radius:10px;background:#22d3ee;color:#09090b;font-weight:700;text-decoration:none}
        a:focus-visible{outline:2px solid #fff;outline-offset:3px}
    </style>
</head>
<body>
    <main>
        <p style="font-family:ui-monospace,monospace;color:#22d3ee;margin-bottom:8px">404</p>
        <h1>That page isn't here.</h1>
        <p>It may have moved when the site was reorganised.</p>
        <a href="/">Go to ${esc(site.title)}</a>
    </main>
</body>
</html>
`;
}

// The nav's lightning-bolt mark in the brand cyan on a dark tile.
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#09090b"/>
  <polygon points="35,8 14,36 31,36 29,56 50,28 33,28" fill="#22d3ee"/>
</svg>
`;

async function writeFavicons({ outRoot }) {
  const PORTFOLIO_ROOT = outRoot;
  const svgChanged = writeIfChanged(path.join(PORTFOLIO_ROOT, 'favicon.svg'), FAVICON_SVG);
  const targets = [['favicon-32.png', 32], ['apple-touch-icon.png', 180]];
  for (const [file, size] of targets) {
    const abs = path.join(PORTFOLIO_ROOT, file);
    if (!svgChanged && fs.existsSync(abs)) continue;
    await sharp(Buffer.from(FAVICON_SVG), { density: Math.ceil((72 * size) / 64) * 2 })
      .resize(size, size)
      .png()
      .toFile(abs);
  }
}

module.exports = { writeIfChanged, writeProjectPages, writeSeoFiles, writeFavicons, projectPath, projectUrl, redirectPageHtml, homeStaticHtml, homeJsonLd, setMediaResolver: (fn) => { resolveMedia = fn || (() => null); } };
