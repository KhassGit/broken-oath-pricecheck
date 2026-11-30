import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../guides/idolRolls.json' with { type: 'json' };
import { eligiblePool, rollLine } from '../guides/idolSimulator.mjs';
import { advanceIdol, nextPool, nextOdds } from '../guides/idolProgression.mjs';
test('one magic prefix survives infusing and awakening with its exact roll and tier', () => {
  const pools = Object.fromEntries(
    ['Prefix', 'Suffix'].map((s) => [s, eligiblePool(data.mods, 'Idol1', 84, s)]),
  );
  const first = rollLine(pools.Prefix, () => 0);
  const pool = nextPool(pools, [first], 'Frost');
  assert.ok(pool.length && pool.every((m) => m.side === 'Suffix' && m.families.includes('Frost')));
  const odds = nextOdds(pool).flatMap((m) => m.tiers);
  assert.ok(Math.abs(odds.reduce((s, t) => s + t.chance, 0) - 1) < 1e-9);
  const magic = advanceIdol(pools, [first], { family: 'Frost' }, () => 0);
  assert.equal(magic.lines[0], first);
  assert.equal(advanceIdol(pools, magic.lines, { family: 'Frost' }), null);
  assert.equal(advanceIdol(pools, [first], { family: 'missing' }), null);
  const rare = advanceIdol(pools, magic.lines, { extra: 4 }, () => 0);
  assert.deepEqual(rare.lines.slice(0, 2), magic.lines);
  assert.equal(rare.lines.length, 6);
  assert.equal(
    new Set(
      rare.lines.map((l) => [...pools.Prefix, ...pools.Suffix].find((m) => m.id === l.id).group),
    ).size,
    6,
  );
  assert.ok(rare.draws.every((d) => d.probability > 0 && d.probability <= 1));
});
