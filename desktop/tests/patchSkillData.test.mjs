import assert from 'node:assert/strict';
import test from 'node:test';
import { selectPatchSkillData } from '../guides/patchSkillData.mjs';
import { patchNotes } from '../guides/patchNotes.mjs';

const source = (patch, hotfix, hour, hash) => ({
  build: patch,
  patch: String(patch),
  hotfix,
  updated: '2026-12-05T' + hour + ':00:00.000Z',
  hash: hash.repeat(16),
});
const hf1 = source(102, 1, '10', 'a');
const hf3 = source(102, 3, '12', 'b');
const change = {
  id: 'split_shot',
  name: 'Split Shot',
  kind: 'changed',
  changes: [{ field: 'Effectiveness', before: 4.1334, after: 11.4637 }],
};
const compare = (before, after, scope = 'observed-range') => ({
  status: 'compared',
  comparison: {
    schema: 1,
    source: 'Broken Oath public API',
    scope,
    before,
    after,
    changes: [change],
  },
});

test('skipped hotfix and cross-build numbers retain their actual endpoints', () => {
  const view = selectPatchSkillData({ patch: 102, hotfix: 3 }, compare(hf1, hf3));
  assert.equal(view.scope, 'observed-range');
  assert.equal(view.before.hotfix, 1);
  assert.equal(view.after.hotfix, 3);
  assert.equal(selectPatchSkillData(patchNotes[0], compare(hf1, hf3)), null);
  const old = source(101, 0, '08', 'c');
  const range = selectPatchSkillData(patchNotes[0], compare(old, hf1));
  assert.equal(range.before.build, 101);
  assert.equal(range.changes[0].changes[0].after, 11.4637);
  assert.match(patchNotes[0].keys, /up to 60% harder at low gem levels/);
  assert.equal(selectPatchSkillData(patchNotes[0], compare(old, hf1, 'adjacent-hotfix')), null);
});
test('unavailable or missing baselines never display invented numeric values', () => {
  const view = selectPatchSkillData(patchNotes[0], { status: 'baseline', source: hf1 });
  assert.equal(view.status, 'baseline');
  assert.deepEqual(view.changes, []);
  assert.equal(selectPatchSkillData(patchNotes[0], null), null);
  assert.equal(selectPatchSkillData(patchNotes[0], compare(hf3, hf1)), null);
});

test('unwritten patches join history without replacing curated notes or hiding earlier revisions', async () => {
  const { patchSkillViews } = await import('../guides/patchSkillData.mjs');
  const { sortPatchHistory } = await import('../guides/patchNotes.mjs');
  const b = source(103, 0, '14', 'd');
  const existing = compare(source(101, 0, '08', 'c'), hf1);
  const model = patchSkillViews(patchNotes, [existing, compare(hf1, hf3), compare(hf3, b)]);
  const sorted = sortPatchHistory(model.entries);
  assert.deepEqual(
    sorted.map((row) => row.id),
    ['api-patch-103-hf0', 'api-patch-102-hf3', 'patch-102-hotfix-1', 'patch'],
  );
  assert.equal(sorted[2], patchNotes[0]);
  assert.match(sorted[0].summary, /No official notes in the Wiki yet/);
  assert.deepEqual(sorted[0].sections, []);
  assert.equal(model.dataFor(sorted[2]).scope, 'observed-range');
  assert.equal(model.dataFor(sorted[1]).after.hotfix, 3);

  const first = patchSkillViews(patchNotes, { status: 'baseline', source: b });
  assert.equal(first.dataFor(first.entries.at(-1)).status, 'baseline');
  assert.equal(patchSkillViews(patchNotes, { status: 'unavailable' }).entries.length, 2);
});
