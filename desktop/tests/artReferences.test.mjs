import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const desktop = fileURLToPath(new URL('../', import.meta.url));
const publicDir = join(desktop, 'public');
const assets =
  /(?:^|['"(\x60])(?:\.\/|\/)?((?:(?:currency|items|ladder-art|market-art|mechanics|sigil-art|wiki-events|wiki-nav|wiki-runes)\/[a-z0-9._/-]+\.(?:png|webp|svg|jpe?g|gif)|(?:tray|cube-infusing)\.png))(?=['")?\x60])/gim;

function catalogueReferences() {
  const sources = ['.'];
  const refs = new Map();
  for (const dir of sources) {
    for (const entry of readdirSync(join(desktop, dir), { withFileTypes: true })) {
      const file = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!['node_modules', 'dist', 'public', 'tests', 'vendor'].includes(basename(file)))
          sources.push(file);
        continue;
      }
      if (!/\.(?:vue|css|m?js|html)$/.test(file)) continue;
      const body = readFileSync(join(desktop, file), 'utf8');
      for (const [, relative] of body.matchAll(assets)) {
        if (!refs.has(relative)) refs.set(relative, file);
      }
    }
  }
  return refs;
}

test('explicit UI artwork URLs point to included assets', () => {
  const refs = catalogueReferences();
  assert.ok(refs.size >= 30, 'art reference scan unexpectedly missed application sources');
  const missing = [...refs].filter(([name]) => !existsSync(join(publicDir, name)));
  assert.deepEqual(missing, [], 'missing public artwork and first referencing file');
});
