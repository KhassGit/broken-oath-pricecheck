import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPatchFeed, feedName } from '../scripts/build-wiki-patch-feed.mjs';

const patch = {
  id: 'patch-103-hotfix-1',
  patch: 103,
  hotfix: 1,
  title: 'Patch 103 Hotfix 1',
  summary: 'Test fixture, not a game change.',
  sections: [['Fixes', ['A synthetic description.']]],
  provenance: { source: 'in-game-guide', build: 'Patch 103 Hotfix 1' },
};
const make = (revision, patches = [patch]) => ({
  schemaVersion: 1, revision, generatedAt: `2026-12-0${revision}T00:00:00.000Z`, patches,
});
async function withStaging(run) {
  const dir = await mkdtemp(join(tmpdir(), 'oath-patches-stage-'));
  try {
    const save = async (name, value) => {
      const file = join(dir, name);
      await writeFile(file, typeof value === 'string' ? value : JSON.stringify(value));
      return file;
    };
    await run({ dir, save, out: join(dir, 'dist') });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('produces only the bounded public JSON and static Pages metadata', () => withStaging(async ({ save, out }) => {
  const file = await save('source.json', make(1));
  assert.equal((await buildPatchFeed(file, out)).revision, 1);
  assert.deepEqual((await readdir(out)).sort(), ['404.html', '_headers', feedName].sort());
  assert.deepEqual(JSON.parse(await readFile(join(out, feedName), 'utf8')), make(1));
  assert.match(await readFile(join(out, '_headers'), 'utf8'), /Cache-Control: public, max-age=300/);
}));
test('rejects duplicate publishing, same-revision changes, stale changes and nonempty output', () => withStaging(async ({ save, out }) => {
  const prev = await save('prev.json', make(2));
  await assert.rejects(buildPatchFeed(await save('new.json', make(3)), out, prev), /unchanged/);
  const updated = [{ ...patch, summary: 'A reviewed correction.' }];
  await assert.rejects(buildPatchFeed(await save('new.json', make(2, updated)), out, prev), /newer/);
  await assert.rejects(buildPatchFeed(await save('new.json', make(1, updated)), out, prev), /newer/);
  await assert.rejects(buildPatchFeed(await save('new.json', { ...make(3, updated), generatedAt: make(2).generatedAt }), out, prev), /newer/);
  await mkdir(out);
  await writeFile(join(out, 'unrelated.txt'), 'Keep private.');
  await assert.rejects(buildPatchFeed(await save('new.json', make(3, updated)), out, prev), /empty staging/);
  assert.deepEqual(await readdir(out), ['unrelated.txt']);
}));
test('rejects malformed, oversized and nonpublic-source input before writing', () => withStaging(async ({ save, out }) => {
  await assert.rejects(buildPatchFeed(await save('new.json', 'x'.repeat(524289)), out), /byte limit/);
  await assert.rejects(buildPatchFeed(await save('new.json', '{'), out));
  await assert.rejects(buildPatchFeed(await save('new.json', make(1, [{ ...patch, provenance: { source: 'private-discord', build: 'Patch 103 Hotfix 1' } }])), out));
  await assert.rejects(readdir(out), { code: 'ENOENT' });
}));