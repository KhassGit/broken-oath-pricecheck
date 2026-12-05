import assert from 'node:assert/strict';
import test from 'node:test';
import { categories, findGuides, translate } from '../guides/catalog.mjs';
import { patchNoteFor, patchNotes } from '../guides/patchNotes.mjs';

test('patch notes are separate, versioned and searchable offline', () => {
  const [hotfix, base] = patchNotes;
  assert.equal(translate(categories.patchNotes, 'en'), 'Patch Notes');
  assert.match(hotfix.title, /Patch 102 · Hotfix 1/);
  assert.match(base.title, /Patch 102 · Online reset/);
  assert.deepEqual(findGuides(patchNotes, 'patchNotes', '', ''), patchNotes);
  assert.equal(findGuides(patchNotes, '', '', 'Game patch')[0], base);
  assert.equal(findGuides(patchNotes, '', '', 'Cogfall Yards')[0], base);
  assert.equal(findGuides(patchNotes, '', '', 'Split Shot')[0], hotfix);
  for (const note of patchNotes) {
    for (const text of [note.title, note.summary, ...note.sections.flat(2)])
      assert.equal(text.split('|').filter(Boolean).length, 4);
  }
  assert.match(base.keys, /12–14% in the patch notes, 30–35% in the catalog/);
  assert.match(base.keys, /Actual in-game rolls are unconfirmed/);
  assert.match(base.keys, /catch-up XP was removed/);
  assert.match(hotfix.keys, /Clearing RL 79 unlocks the Riven Atlas/);
  assert.doesNotMatch(base.keys, /Clearing RL 79 unlocks the Riven Atlas/);
});

test('legacy Game patch bookmarks reach the base patch, not an installed ID dump', () => {
  assert.equal(patchNoteFor({ category: 'codex', id: 'patch' }), patchNotes[1]);
  assert.equal(patchNoteFor({ category: 'patchNotes', id: 'patch-102-hotfix-1' }), patchNotes[0]);
  assert.equal(patchNoteFor({ category: 'codex', id: 'patch-102-hotfix-1' }), undefined);
  assert.equal(patchNoteFor({ category: 'gems', id: 'patch' }), undefined);
});
