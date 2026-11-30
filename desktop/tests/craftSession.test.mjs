import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { craftStep, freshItem, gearOps, cubeOps } from '../guides/craftSession.mjs';
const catalog = (name) =>
  JSON.parse(readFileSync(new URL('../guides/' + name + '.json', import.meta.url)));
const forge = catalog('forgeReference').recipes;
const { bases } = catalog('cubeItems');
const base = bases.find((b) => b.id === 'silk_helm_4');
const socket = {
  ...forge.find((r) => r.id === 'forge_socket'),
  category: 'forge',
  recipe: 'Socket',
};
test('Forge socket followed by Cube Blank Slate preserves the socket, potential and total costs', () => {
  const start = freshItem(base.id);
  const withSocket = craftStep(start, socket, base, [], {}, () => 0);
  const cleared = craftStep(
    withSocket,
    { recipe: 'Blank Slate', materialCosts: { 'Rune II+': 2 } },
    base,
    [],
  );
  assert.equal(cleared.sockets, 1);
  assert.equal(cleared.rarity, 'Normal');
  assert.equal(cleared.potential, 38);
  assert.deepEqual(cleared.spent, { rune: 2, 'Rune II+': 2 });
  assert.equal(withSocket.steps.length, 1);
  assert.equal(start.sockets, 0);
});
test('rejected operation leaves inputs intact', () => {
  const item = { ...freshItem(base.id), potential: 1 };
  assert.throws(() => craftStep(item, socket, base, []), /Insufficient Forge Potential/);
  assert.deepEqual(item.spent, {});
  assert.equal(item.potential, 1);
});
test('every catalog operation has a workshop', () => {
  assert.deepEqual(
    forge.filter((r) => !gearOps.has(r.kind)),
    [],
  );
  assert.deepEqual(
    catalog('cubeReference').filter(
      (r) =>
        !cubeOps.has(r.recipe) &&
        !['Runes', 'Jewels'].includes(r.family) &&
        !['SigilBind', 'OathBind'].includes(r.op),
    ),
    [],
  );
});
