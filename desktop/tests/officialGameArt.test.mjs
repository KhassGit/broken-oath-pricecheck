import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import local from '../local-game-art.cjs';
import cdn from '../official-game-art.cjs';
import manifest from '../officialGameArt.json' with { type: 'json' };
import { gameArtSrc, officialItemArt } from '../gameArtSrc.mjs';

const base = 'https://api.playbrokenoath.com/v1/static/b102/icons/128/';
const sample = Buffer.alloc(20);
sample.write('RIFF', 0);
sample.writeUInt32LE(sample.length - 8, 4);
sample.write('WEBP', 8);
const entry = {
  slug: 'fixture',
  bytes: sample.length,
  sha256: createHash('sha256').update(sample).digest('hex'),
};
const response = (
  body = sample,
  { url = base + 'fixture.webp', type = 'image/webp', length, redirected = false } = {},
) => {
  const x = new Response(body, {
    headers: { 'Content-Type': type, ...(length ? { 'Content-Length': length } : {}) },
  });
  return Object.defineProperties(x, { url: { value: url }, redirected: { value: redirected } });
};

test('loads only pinned exact WebP bytes without cookies, referrer, or redirects', async () => {
  const exact = await cdn.fetchPinned(entry, async (url, opts) => {
    assert.equal(url, base + 'fixture.webp');
    assert.equal(opts.credentials, 'omit');
    assert.equal(opts.redirect, 'error');
    assert.equal(opts.referrerPolicy, 'no-referrer');
    assert.ok(opts.signal instanceof AbortSignal);
    return response();
  });
  assert.deepEqual(exact, sample);
  const variants = [
    () => response(sample, { url: 'https://other.invalid/file.webp' }),
    () => response(sample, { redirected: true }),
    () => response(sample, { type: 'text/html' }),
    () => response(sample, { length: '99999' }),
    () => response(Buffer.concat([sample, sample])),
    () => response(sample.subarray(0, -1)),
    () => response(Buffer.alloc(sample.length)),
  ];
  for (const variant of variants) assert.equal(await cdn.fetchPinned(entry, variant), null);
  const refuseRequest = () => assert.fail('invalid input must not trigger fetch');
  assert.equal(await cdn.fetchPinned({ ...entry, slug: '../../secret' }, refuseRequest), null);
  assert.equal(await cdn.fetchPinned({ ...entry, bytes: 33 * 1024 }, refuseRequest), null);
});

test('one fixed startup batch, no network dispatch on renderer lookup', async (t) => {
  const cache = await mkdtemp(path.join(tmpdir(), 'oath-official-'));
  t.after(() => rm(cache, { force: true, recursive: true }));
  const requests = [];
  const read = cdn.createOfficialGameArt(cache, async (url) => {
    requests.push(url);
    throw new Error('offline');
  });
  await Promise.all(Object.keys(manifest.items).map((id) => read(id)));
  assert.deepEqual(
    requests.sort(),
    Object.values(manifest.items)
      .map((x) => base + x.slug + '.webp')
      .sort(),
  );
  for (const id of [...Object.keys(manifest.items), 'idol_ancestor', '../../secret'])
    assert.equal(await read(id), null);
  assert.equal(requests.length, 8);
});

test('exact routing and offline fallback for Ash and Rupture Sigil, never official Ancestor', async (t) => {
  assert.equal(
    officialItemArt('ash_tome_9', 'fallback', true),
    'oath-art://official/ash_tome_9.webp',
  );
  assert.equal(
    officialItemArt('rupture_sigil', 'fallback', true),
    'oath-art://official/rupture_sigil.webp',
  );
  assert.equal(officialItemArt('idol_ancestor', 'fallback', true), 'fallback');
  assert.equal(
    gameArtSrc('./market-art/i_idol_ancestor.webp', true),
    'oath-art://catalog/i_idol_ancestor.webp',
  );
  assert.equal(officialItemArt('ash_tome_9', 'fallback', false), 'fallback');
  const root = await mkdtemp(path.join(tmpdir(), 'oath-official-protocol-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  await mkdir(path.join(root, 'items'));
  await writeFile(path.join(root, 'tray.png'), 'neutral fallback');
  await writeFile(path.join(root, 'items/ash_tome_9.webp'), 'bundled item fallback');
  let handler;
  local.registerGameArt(
    { handle: (_, f) => (handler = f) },
    path.join(root, 'missing'),
    path.join(root, 'market-art'),
    async () => [],
    async () => null,
  );
  const lookup = (id) => handler({ method: 'GET', url: 'oath-art://official/' + id + '.webp' });
  assert.equal(await (await lookup('ash_tome_9')).text(), 'bundled item fallback');
  assert.equal(await (await lookup('rupture_sigil')).text(), 'neutral fallback');
  assert.equal((await lookup('idol_ancestor')).status, 404);
  assert.equal((await lookup('ash_tome_9?x=1')).status, 404);
});
