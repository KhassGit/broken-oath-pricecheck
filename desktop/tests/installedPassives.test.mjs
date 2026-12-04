import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPassiveStatSources } from '../guides/installedPassives.mjs';

const life = [['Vitality', 'Start', 'Flat', [], 20, 2]];
const fire = [['Fire Power', 'Start', 'Inc', ['Fire'], 12, 1]];

test('an installed tree replaces values and drops stats removed in the patch', () => {
  const sources = { Life: life, BrandCount: life };
  applyPassiveStatSources(sources, { Damage: fire });
  assert.deepEqual(sources, { Damage: fire });
});

test('missing, empty or malformed scanner output keeps the bundled tree intact', () => {
  const sources = { Life: life };
  for (const invalid of [undefined, {}, { Damage: fire, Life: [['bad']] }]) {
    applyPassiveStatSources(sources, invalid);
    assert.deepEqual(sources, { Life: life });
  }
});
