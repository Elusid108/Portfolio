#!/usr/bin/env node
// Bring existing full-size images down to the same cap new uploads get
// (long side <= FULL_IMAGE_MAX px, WebP quality FULL_IMAGE_QUALITY). Files are
// replaced in place under the same name, so no project data changes. Thumbnails
// and posters are left alone, and an image is only replaced when the result is
// at least 15% smaller.
//
//   npm run resize-images               # report what would change (nothing is written)
//   npm run resize-images -- --apply    # do it
//   npm run resize-images -- --apply <file> ...   # only these files

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { FULL_IMAGE_MAX, FULL_IMAGE_QUALITY } = require('../lib/media');

const MEDIA_DIR = path.join(__dirname, '..', '..', 'media');
const MIN_SAVING = 0.15;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_')) continue; // _trash and other private folders
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs, out);
    else if (/\.webp$/i.test(entry.name) && !/-(thumb|poster)\.webp$/i.test(entry.name)) out.push(abs);
  }
  return out;
}

const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const only = args.filter((a) => !a.startsWith('--')).map((a) => path.resolve(a));
  const files = only.length ? only : walk(MEDIA_DIR);
  let before = 0, after = 0, changed = 0;

  for (const file of files) {
    const size = fs.statSync(file).size;
    let meta;
    try { meta = await sharp(file).metadata(); } catch (err) { console.warn(`skip (unreadable): ${file}`); continue; }
    const longSide = Math.max(meta.width || 0, meta.height || 0);
    if (longSide <= FULL_IMAGE_MAX && size < 600 * 1024) continue; // already small enough
    if ((meta.pages || 1) > 1) continue; // animated: leave alone

    const out = await sharp(file)
      .resize(FULL_IMAGE_MAX, FULL_IMAGE_MAX, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: FULL_IMAGE_QUALITY })
      .toBuffer();
    if (out.length > size * (1 - MIN_SAVING)) continue;

    before += size; after += out.length; changed++;
    console.log(`${apply ? 'resized' : 'would resize'}: ${path.relative(MEDIA_DIR, file)}  ${longSide}px ${mb(size)} -> ${mb(out.length)}`);
    if (apply) {
      const tmp = `${file}.tmp`;
      fs.writeFileSync(tmp, out);
      fs.renameSync(tmp, file);
    }
  }

  console.log(`\n${changed} of ${files.length} image(s) ${apply ? 'resized' : 'would be resized'}: ${mb(before)} -> ${mb(after)} (saves ${mb(before - after)}).`);
  if (!apply && changed) console.log('Nothing was written. Run again with "-- --apply" to resize them.');
}

main().catch((err) => { console.error(err); process.exit(1); });
