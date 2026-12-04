import assert from 'node:assert/strict';
import { test } from 'node:test';
import { useArchivedLadder } from '../ladderArchive.mjs';

test('an empty post-reset feed does not hide the former league index', () => {
  const old = { end: '2026-12-04T15:27:07Z' };
  const current = { end: '2026-12-31T16:00:00Z' };
  const now = Date.parse('2026-12-04T22:00:00Z');
  const snapshot = { heroes: [{ hero: 'old' }] };
  assert.equal(useArchivedLadder(old, snapshot, { heroes: [] }, now), true);
  assert.equal(useArchivedLadder(old, snapshot, { heroes: [{ hero: 'old' }] }, now), false);
  assert.equal(useArchivedLadder(current, snapshot, { heroes: [] }, now), false);
  assert.equal(useArchivedLadder(old, { heroes: [] }, { heroes: [] }, now), false);
});
