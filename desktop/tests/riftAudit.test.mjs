import { test } from 'node:test';
import assert from 'node:assert/strict';
import farmParser from '../personal/mapFarm.cjs';

test('Rift wallet audit survives event eviction and closes at zone exit', () => {
  const farm = farmParser.newMap();
  let stamp = 100;
  const line = (s) => farmParser.recordMap(farm, s, () => ++stamp);
  line('TelLevel1: zone_enter L_Zone_Rift');
  for (let i = 0; i < 60; i++) line('Pouch1: gloomsilver 10 -> 11 (+1)');
  line('COOP: my drop 8 rivenstone:2 from the host');
  line('Pouch1: rivenstone 1 -> 3 (+2)');
  line('Telemetry: zone_exit Rift reason complete');
  line('Pouch1: gloomsilver 11 -> 18 (+7)');
  line('TelLevel1: zone_enter L_Zone_Rift');
  assert.equal(farm.currencyEvents.length, 24);
  const [first, next] = farm.riftAudits;
  assert.equal(first.coins.gloomsilver.wallet, 60);
  assert.equal(first.coins.gloomsilver.hud, 0);
  assert.equal(first.coins.gloomsilver.since, 102);
  assert.equal(first.coins.rivenstone.hud, 2);
  assert.equal(first.coins.rivenstone.since, 0);
  assert.ok(first.end < next.start);
  assert.deepEqual(next.coins, {});
});
