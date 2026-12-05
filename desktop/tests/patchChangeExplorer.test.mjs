import assert from 'node:assert/strict';
import test from 'node:test';
import {
  matchesPatchQuery,
  patchComparisons,
  patchFileComparisons,
  patchKind,
} from '../guides/patchChangeExplorer.mjs';
import { patchNotes } from '../guides/patchNotes.mjs';

test('patch change search matches multilingual labels, terms and equivalent range dashes', () => {
  assert.equal(matchesPatchQuery('orbit 70-85%', 'Orbit', '70–85%'), true);
  assert.equal(matchesPatchQuery('гейт здоровье', 'Гейт', 'Здоровье'), true);
  assert.equal(matchesPatchQuery('orbit fire', 'Orbit', 'lightning'), false);
  assert.equal(matchesPatchQuery('   ', 'Orbit'), true);
});

test('patch filters preserve distinct game-data and verification categories', () => {
  const keys = patchNotes.flatMap((note) => note.sections.map(([heading]) => patchKind(heading)));
  assert.ok(patchFileComparisons.patch.rows.every(({ kind }) => kind === 'files'));
  for (const kind of ['buff', 'nerf', 'fix', 'added', 'change']) {
    assert.ok(keys.includes(kind), kind);
  }
  assert.equal(patchComparisons.patch.filter(({ kind }) => kind === 'disputed').length, 1);
  const conflict = patchComparisons.patch.find(({ kind }) => kind === 'disputed');
  assert.equal(conflict.before, null);
  assert.equal(conflict.after, null);
  assert.match(conflict.note, /Patch notes: 12–14%; catalog: 30–35%/);
  assert.match(conflict.note, /Not verified in game/);
  assert.deepEqual(
    patchComparisons['patch-102-hotfix-1']
      .filter(({ kind }) => kind === 'buff')
      .map(({ term }) => term),
    ['Power Shot', 'Split Shot'],
  );
});
