import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../guides/idolRolls.json' with { type: 'json' };
import { eligiblePool, rollLine } from '../guides/idolSimulator.mjs';
import { nextPool, nextOdds } from '../guides/idolProgression.mjs';
import { awaken, infuseIdol, rareLineCount, simulateRoute } from '../guides/idolRoute.mjs';
test('rare count uses level caps and native thresholds', () => {
  for (const [level, n, count] of [
    [20, 0.99, 3],
    [25, 0.449, 4],
    [25, 0.45, 5],
    [84, 0.849, 5],
    [84, 0.85, 6],
  ])
    assert.equal(
      rareLineCount(level, () => n),
      count,
    );
});
test('one magic prefix survives infusing and awakening with its exact roll and tier', () => {
  const pools = Object.fromEntries(
    ['Prefix', 'Suffix'].map((s) => [s, eligiblePool(data.mods, 'Idol1', 84, s)]),
  );
  const first = rollLine(pools.Prefix, () => 0);
  const pool = nextPool(pools, [first], 'Ward');
  assert.ok(pool.length && pool.every((m) => m.side === 'Suffix' && m.families.includes('Ward')));
  const odds = nextOdds(pool).flatMap((m) => m.tiers);
  assert.ok(Math.abs(odds.reduce((s, t) => s + t.chance, 0) - 1) < 1e-9);
  let seed = 17;
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const magic = infuseIdol(pools, [first], 'Ward', rng);
  assert.equal(magic.lines[0], first);
  assert.equal(infuseIdol(pools, magic.lines, 'Ward'), null);
  assert.equal(infuseIdol(pools, [first], 'missing'), null);
  const rare = awaken(pools, magic.lines, 84, () => 0.99);
  assert.ok(magic.lines.every((l) => rare.lines.includes(l)));
  assert.equal(rare.lines.length, 6);
  assert.equal(
    new Set(
      rare.lines.map((l) => [...pools.Prefix, ...pools.Suffix].find((m) => m.id === l.id).group),
    ).size,
    6,
  );
  assert.ok(!nextPool(pools, [first], 'Frost').some((m) => /Cold Resistance/i.test(m.name)));
  const stats = simulateRoute(pools, 84, first.id, 0, 'Ward', magic.lines[1].id, '', 5000, rng);
  assert.ok(
    stats.final > 0 &&
      stats.final <= stats.second &&
      stats.second <= stats.first &&
      stats.first < stats.trials,
  );
});
