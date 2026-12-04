import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPassiveStatSources, loadWikiSources } from '../guides/installedPassives.mjs';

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

test('public passives survive both scanner IPC and installed projection exceptions', async () => {
  for (const failOnRead of [true, false]) {
    const calls = [];
    const readError = new Error('scanner unavailable');
    const parseError = new Error('damaged installed projection');
    await loadWikiSources(
      () => {
        if (failOnRead) throw readError;
        return { build: 102 };
      },
      async () => ({ build: 102, passives: { Damage: fire } }),
      () => {
        throw parseError;
      },
      (record) => calls.push(record.passives),
      (source, error) => calls.push([source, error.message]),
    );
    assert.deepEqual(calls, [
      ['installed', failOnRead ? readError.message : parseError.message],
      { Damage: fire },
    ]);
  }
});
