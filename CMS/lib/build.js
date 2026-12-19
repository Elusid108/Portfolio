// Production build steps run at publish time, so the live site ships plain
// JavaScript and a static stylesheet instead of compiling in the visitor's browser:
//
//   - the template's <script type="text/babel"> JSX is compiled with esbuild into
//     assets/app.<hash>.js (replaces Babel Standalone, ~3 MB + an in-browser compile)
//   - Tailwind classes used by the template (and the static project pages) are
//     compiled with Tailwind v3 into assets/site.<hash>.css, together with the
//     template's own <style> block (replaces the Tailwind play CDN)
//
// Hashed filenames let browsers cache the assets indefinitely; stale ones are pruned.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const esbuild = require('esbuild');
const postcss = require('postcss');
const tailwindcss = require('tailwindcss');

const PORTFOLIO_ROOT = path.join(__dirname, '..', '..');

// React is served from the site itself (assets/vendor.<hash>.js) rather than a
// CDN: one less connection, and the site no longer depends on a third party being up.
const NODE_MODULES = path.join(__dirname, '..', 'node_modules');
function vendorBundle() {
  const read = (rel) => fs.readFileSync(path.join(NODE_MODULES, ...rel.split('/')), 'utf-8');
  try {
    return [read('react/umd/react.production.min.js'), read('react-dom/umd/react-dom.production.min.js')].join('\n');
  } catch (err) {
    throw new Error('React is not installed for the CMS. Run "npm install" in the CMS folder, then publish again.');
  }
}

// Self-hosted variable fonts (one file per family covers every weight). The
// latin-ext files are only downloaded by pages that use those characters.
const FONTS = [
  { family: 'Inter', pkg: '@fontsource-variable/inter', file: 'inter-latin-wght-normal.woff2', weight: '100 900',
    range: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' },
  { family: 'Inter', pkg: '@fontsource-variable/inter', file: 'inter-latin-ext-wght-normal.woff2', weight: '100 900',
    range: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF' },
  { family: 'JetBrains Mono', pkg: '@fontsource-variable/jetbrains-mono', file: 'jetbrains-mono-latin-wght-normal.woff2', weight: '100 800',
    range: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' },
  { family: 'JetBrains Mono', pkg: '@fontsource-variable/jetbrains-mono', file: 'jetbrains-mono-latin-ext-wght-normal.woff2', weight: '100 800',
    range: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }
];
// The font the first screen of text needs; pages preload it.
const PRELOAD_FONT = 'assets/fonts/inter-latin-wght-normal.woff2';

// Copies the font files into assets/fonts/ and returns their @font-face rules
// (URLs are relative to the stylesheet in assets/).
function writeFonts(assetsDir) {
  const fontsDir = path.join(assetsDir, 'fonts');
  fs.mkdirSync(fontsDir, { recursive: true });
  return FONTS.map((f) => {
    const src = path.join(NODE_MODULES, ...f.pkg.split('/'), 'files', f.file);
    const dest = path.join(fontsDir, f.file);
    if (!fs.existsSync(src)) throw new Error('Site fonts are not installed for the CMS. Run "npm install" in the CMS folder, then publish again.');
    if (!fs.existsSync(dest) || fs.statSync(dest).size !== fs.statSync(src).size) fs.copyFileSync(src, dest);
    return `@font-face{font-family:'${f.family}';font-style:normal;font-display:swap;font-weight:${f.weight};src:url(fonts/${f.file}) format('woff2');unicode-range:${f.range}}`;
  }).join('\n');
}

const JSX_BLOCK_RE = /<script type="text\/babel">([\s\S]*?)<\/script>/;
const STYLE_BLOCK_RE = /<style>([\s\S]*?)<\/style>/;

function hashOf(content) {
  return crypto.createHash('sha1').update(content).digest('hex').slice(0, 10);
}

// Writes assets/<name>.<hash>.<ext> (unchanged content keeps its file and its git blob).
function writeAsset(assetsDir, name, ext, content) {
  fs.mkdirSync(assetsDir, { recursive: true });
  const file = `${name}.${hashOf(content)}.${ext}`;
  const abs = path.join(assetsDir, file);
  if (!fs.existsSync(abs) || fs.readFileSync(abs, 'utf-8') !== content) {
    fs.writeFileSync(abs, content, 'utf-8');
  }
  return `assets/${file}`;
}

function pruneAssets(assetsDir, keepWebPaths) {
  if (!fs.existsSync(assetsDir)) return;
  const keep = new Set(keepWebPaths.map((p) => path.basename(p)));
  for (const entry of fs.readdirSync(assetsDir)) {
    if (/^(app|site|vendor|viewer)\.[0-9a-f]{10}\.(js|css)$/.test(entry) && !keep.has(entry)) {
      try { fs.unlinkSync(path.join(assetsDir, entry)); } catch (_) { /* ignore */ }
    }
  }
}

function compileJsx(source) {
  try {
    const result = esbuild.transformSync(source, {
      loader: 'jsx',
      jsxFactory: 'React.createElement',
      jsxFragment: 'React.Fragment',
      target: 'es2019',
      minify: true,
      legalComments: 'none'
    });
    return result.code;
  } catch (err) {
    const first = err.errors && err.errors[0];
    const where = first && first.location ? ` (template script line ${first.location.line})` : '';
    throw new Error(`Site script failed to compile${where}: ${first ? first.text : err.message}`);
  }
}

async function compileCss(templateCss, contentSources) {
  const input = `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n${templateCss}`;
  const result = await postcss([
    tailwindcss({
      content: contentSources.map((raw) => ({ raw, extension: 'html' })),
      theme: { extend: {} },
      plugins: []
    })
  ]).process(input, { from: undefined });
  const minified = await esbuild.transform(result.css, { loader: 'css', minify: true, legalComments: 'none' });
  return minified.code;
}

/**
 * Turns the filled-in template into production HTML plus hashed assets.
 * @param {string} html  template with data/meta already injected
 * @param {string[]} extraContent  other markup that uses Tailwind classes (project pages, data)
 * @param {string} outRoot  folder the site is written to (repo root, or CMS/.preview)
 * @param {string} viewerSource  3D viewer script, written as its own lazily-loaded asset
 * @returns {Promise<{ html: string, cssPath: string, jsPath: string, viewerPath: string }>}
 */
async function buildSite(html, extraContent = [], outRoot = PORTFOLIO_ROOT, viewerSource = '') {
  const assetsDir = path.join(outRoot, 'assets');
  const jsxMatch = html.match(JSX_BLOCK_RE);
  if (!jsxMatch) throw new Error('Template is missing its <script type="text/babel"> block');
  const styleMatch = html.match(STYLE_BLOCK_RE);
  const templateCss = styleMatch ? styleMatch[1] : '';

  const js = compileJsx(jsxMatch[1]);
  const css = `${writeFonts(assetsDir)}\n${await compileCss(templateCss, [html, ...extraContent])}`;

  const jsPath = writeAsset(assetsDir, 'app', 'js', js);
  const cssPath = writeAsset(assetsDir, 'site', 'css', css);
  const vendorPath = writeAsset(assetsDir, 'vendor', 'js', vendorBundle());
  // The 3D viewer is only fetched when a visitor opens a model.
  const viewerPath = viewerSource
    ? writeAsset(assetsDir, 'viewer', 'js', (await esbuild.transform(viewerSource, { loader: 'js', minify: true, target: 'es2019', legalComments: 'none' })).code)
    : '';
  pruneAssets(assetsDir, [jsPath, cssPath, vendorPath, viewerPath].filter(Boolean));

  let out = html;
  if (styleMatch) out = out.replace(styleMatch[0], () => '');
  out = out.replace('{{SITE_CSS}}', () => `<link rel="stylesheet" href="${cssPath}">`);
  out = out.replace(JSX_BLOCK_RE, () => [`<script defer src="${vendorPath}"></script>`, `<script defer src="${jsPath}"></script>`].join('\n    '));
  out = out.replace('{{VIEWER_CORE_SRC}}', () => viewerPath);
  out = out.replace('{{FONT_PRELOAD}}', () => `<link rel="preload" as="font" type="font/woff2" href="${PRELOAD_FONT}" crossorigin>`);
  return { html: out, cssPath, jsPath, viewerPath };
}

module.exports = { buildSite, PRELOAD_FONT };
