import assert from 'node:assert/strict';
import test from 'node:test';
import { findGuides, translate } from '../guides/catalog.mjs';
import { patchNotes } from '../guides/patchNotes.mjs';
import { patchTermGuides } from '../guides/patchTermGuides.mjs';
import { patchTermSegments, patchTermTargets } from '../guides/patchTermLinks.mjs';

const targets = patchTermTargets.map(([category, id]) => ({ category, id }));

test('patch links resolve full names to exact articles and leave unresolved terms as text', () => {
  const text = 'The Cogfall Yards, The Gnome Realms, and Wild Trog’s Thunderchord';
  const segments = patchTermSegments(text, targets);
  assert.equal(segments.map((s) => s.text).join(''), text);
  assert.deepEqual(
    segments.flatMap((s) => s.entry?.id || []),
    ['cogfall-yards', 'gnomes', 'unique-community_wild_trogs_thunderchord'],
  );
  assert.equal(
    patchTermSegments('The Cogfall Yards', [{ category: 'loot', id: 'cogfall-yards' }]).some(
      (s) => s.entry,
    ),
    false,
  );
  assert.equal(
    patchTermSegments('Wild Quiverling', targets).some((s) => s.entry),
    false,
  );
  assert.equal(patchTermSegments('The Cogfall Yards가', targets)[1].entry.id, 'cogfall-yards');
  assert.equal(patchTermSegments('打开裂隙地图集即可', targets)[1].entry.id, 'riven-atlas');
});

test('both articles are independently searchable and evidence limits remain visible', () => {
  const [yards, atlas] = patchTermGuides;
  assert.equal(
    findGuides([...patchNotes, ...patchTermGuides], '', '', 'The Cogfall Yards')[0],
    yards,
  );
  assert.equal(findGuides(patchTermGuides, 'mechanics', '', 'Атлас Ривен')[0], atlas);
  assert.match(
    yards.paragraphs[2],
    /Cogfall-specific unlock, spawn chance or unique drop was not verified/,
  );
  const hidden = patchNotes[1].sections.find(([title]) =>
    translate(title, 'en').includes('From game data'),
  );
  assert.ok(hidden);
  assert.match(hidden[1][0], /2\.898 to 3\.6225 for Leap Slam/);
  assert.match(hidden[1][1], /not measured DPS/);
  assert.match(hidden[1][1], /do not distinguish which 102 update/);
});

test('Orbit of the Forge opens the War Crown, not the identically named Capstone', () => {
  const unrelated = {
    category: 'codex',
    id: 'dragonling-paladin_hammerbearer_capstone',
    title: 'Orbit of the Forge',
  };
  const warCrown = patchTermGuides.find(
    (row) => row.id === 'dragonling-paladin_a2_hammerbearer_war',
  );
  const catalog = [unrelated, ...patchTermGuides];
  assert.equal(patchTermSegments('Orbit of the Forge', [unrelated])[1].entry, undefined);
  assert.equal(patchTermSegments('Orbit of the Forge', catalog)[1].entry, warCrown);
  assert.equal(findGuides(patchTermGuides, '', '', 'Orbit of the Forge')[0], warCrown);
  assert.match(warCrown.paragraphs[0], /25% more damage for Orbit skills/);
  assert.match(warCrown.paragraphs[1], /applies to the War Crown, not the Capstone/);
  const prose = patchNotes[1].sections.flat(2).find((text) => text.includes('Orbit of the Forge'));
  assert.ok(patchTermSegments(prose, catalog).some((segment) => segment.entry === warCrown));
});
