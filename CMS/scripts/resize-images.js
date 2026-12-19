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

// On Windows sharp keeps a file it opened by path locked for a while, which
// blocks replacing it. Read the bytes ourselves so sharp never holds the file.
sharp.cache(false);

const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// Replace `file` with `data`: temp file + rename, retried because OneDrive or
// antivirus can hold a file for a moment. The original stays intact on failure.
function replaceFile(file, data) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, data);
  for (let attempt = 0; ; attempt++) {
    try { fs.renameSync(tmp, file); return; }
    catch (err) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(err.code) || attempt >= 8) {
        try { fs.unlinkSync(tmp); } catch (_) { /* leave it */ }
        throw err;
      }
      wait(150 * (attempt + 1));
    }
  }
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_')) continue; // _trash and other private folders
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs, out);
    else if (/\.webp\.tmp$/i.test(entry.name)) { try { fs.unlinkSync(abs); } catch (_) { /* leftover from an interrupted run */ } }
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
  let before = 0, after = 0, changed = 0, failed = 0;

  for (const file of files) {
    let input;
    try { input = fs.readFileSync(file); } catch (err) { console.warn(`skip (unreadable): ${file}`); continue; }
    const size = input.length;
    let meta;
    try { meta = await sharp(input).metadata(); } catch (err) { console.warn(`skip (unreadable): ${file}`); continue; }
    const longSide = Math.max(meta.width || 0, meta.height || 0);
    if (longSide <= FULL_IMAGE_MAX && size < 600 * 1024) continue; // already small enough
    if ((meta.pages || 1) > 1) continue; // animated: leave alone

    const out = await sharp(input)
      .resize(FULL_IMAGE_MAX, FULL_IMAGE_MAX, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: FULL_IMAGE_QUALITY })
      .toBuffer();
    if (out.length > size * (1 - MIN_SAVING)) continue;

    if (apply) {
      try { replaceFile(file, out); }
      catch (err) {
        failed++;
        console.warn(`could not replace (${err.code || err.message}), left as it was: ${path.relative(MEDIA_DIR, file)}`);
        continue;
      }
    }
    before += size; after += out.length; changed++;
    console.log(`${apply ? 'resized' : 'would resize'}: ${path.relative(MEDIA_DIR, file)}  ${longSide}px ${mb(size)} -> ${mb(out.length)}`);
  }

  console.log(`\n${changed} of ${files.length} image(s) ${apply ? 'resized' : 'would be resized'}: ${mb(before)} -> ${mb(after)} (saves ${mb(before - after)}).`);
  if (failed) console.log(`${failed} image(s) could not be replaced and were left as they were. Run the command again to retry them.`);
  if (!apply && changed) console.log('Nothing was written. Run again with "-- --apply" to resize them.');
}

main().catch((err) => { console.error(err); process.exit(1); });
