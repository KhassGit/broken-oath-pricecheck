import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { socketArtSources, socketItemArt } from '../gameArtSrc.mjs';

const read = (file) => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
const manifest = read('localArt.json');
const catalog = read('art.json');
const sockets = socketArtSources(read('guides/socketItems.json'));

test('every missing game rune portrait has its exact bundled glyph, with no dangling files', () => {
  const missing = Object.entries(catalog.rune)
    .filter(([, icon]) => !manifest.catalog.includes(icon))
    .map(([id]) => id)
    .sort();
  const actual = readdirSync(new URL('../public/wiki-runes/', import.meta.url))
    .map((file) => file.replace(/\.svg$/, ''))
    .sort();
  assert.deepEqual(missing, actual);
  for (const id of missing) {
    const expected = './wiki-runes/' + id + '.svg';
    assert.equal(socketItemArt('rune_' + id, sockets), expected);
    assert.equal(socketItemArt(id, sockets), expected);
  }
  assert.equal(socketItemArt('rune_other', sockets), '');
});

test('each exact game jewel ID and its scanner alias point to one packaged file', () => {
  const jewels = manifest.items.filter((id) => id.startsWith('rune_jw_'));
  assert.ok(jewels.length);
  for (const id of jewels) {
    const expected = './items/' + id + '.webp';
    assert.equal(socketItemArt(id, sockets), expected);
    assert.equal(socketItemArt(id.replace(/^rune_/, ''), sockets), expected);
    assert.ok(readFileSync(new URL('../public/' + expected, import.meta.url)).length);
  }
  assert.equal(socketItemArt('jw_invented_4', sockets), '');
  assert.equal(socketItemArt('../fe', sockets), '');
});
