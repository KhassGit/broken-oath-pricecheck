import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { baseFamilyOf, gripOf } from '../guides/baseFamilies.mjs';

const { bases } = JSON.parse(readFileSync(new URL('../guides/gameIndex.json', import.meta.url)));

function entry(id) {
  const base = bases.find((row) => row.id === id);
  assert.ok(base, id);
  return { ...base, category: 'bases', group: base.slot };
}

test('weapon navigation separates weapon family from grip', () => {
  for (const [id, family, grip] of [
    ['greataxe_1', 'Axes', 'Two-handed'],
    ['greatspear_1', 'Spears', 'Two-handed'],
    ['blades_1', 'Swords', 'Paired'],
    ['sword1h_1', 'Swords', 'One-handed'],
    ['bow_1', 'Bows', 'Two-handed'],
  ]) {
    const weapon = entry(id);
    assert.equal(baseFamilyOf(weapon).split('|')[0], family, id);
    assert.equal(gripOf(weapon).split('|')[0], grip, id);
  }
});

test('every weapon base appears under a family and a known grip', () => {
  const weapons = bases.filter((base) => base.slot === 'MainHand');
  assert.ok(weapons.length);
  for (const base of weapons) {
    const weapon = entry(base.id);
    assert.ok(baseFamilyOf(weapon), base.id);
    assert.ok(
      ['One-handed', 'Two-handed', 'Paired'].includes(gripOf(weapon).split('|')[0]),
      base.id,
    );
    if (['Dual Blades', 'Mace and Shield'].includes(base.kind)) {
      assert.equal(gripOf(weapon).split('|')[0], 'Paired', base.id);
    }
  }
});

test('hybrid armour has a distinct family from pure armour', () => {
  assert.equal(baseFamilyOf(entry('chain_chest_1')).split('|')[0], 'Armour / Energy shield');
  assert.equal(baseFamilyOf(entry('plate_chest_1')).split('|')[0], 'Armour');
});

test('off-hand bases are grouped by equipment kind', () => {
  for (const [id, family] of [
    ['shield_1', 'Shields'],
    ['hunters_quiver', 'Quivers'],
    ['tome_1', 'Tomes'],
  ]) {
    assert.equal(baseFamilyOf(entry(id)).split('|')[0], family);
  }
});

test('idol sizes include the square Ancestor Idol in the four-cell filter', () => {
  const idols = bases.filter((base) => base.slot === 'Idol');
  const grouped = idols.map((base) => baseFamilyOf(entry(base.id)).split('|')[0]);
  assert.deepEqual(grouped.sort(), [
    '1 cell',
    '2 cells',
    '2 cells',
    '3 cells',
    '3 cells',
    '4 cells',
    '4 cells',
    '4 cells',
  ]);
});
