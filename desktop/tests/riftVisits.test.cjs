const { test } = require('node:test');
const assert = require('node:assert/strict');
const { recordVisit } = require('../personal/riftVisits.cjs');
test('pair the Rift exit clock across a millisecond boundary and count only observed pickups', () => {
  const session = {};
  const add = (ms, msg) => recordVisit(session, 'LogBrokenOath: ' + msg, () => ms);
  add(0, 'Display: SigTel96: Rift start slotted 0 pouch 0 core 0');
  add(3, 'Display: Core: +2 Core Sigil (daily oath) - 16 held, slot open');
  add(4, 'Display: Core: +1 Core Sigil (drop) - 17 held, slot open');
  add(5, 'Display: Sigil: +1 Sigil of Hoard · IV (hoard.4.Ground), pouch 732');
  add(6, 'Display: Sigil: +2 Sigil of Hoard · IV (hoard.4.raiders), pouch 734');
  add(7, 'Display: SigTel96: zone_exit Rift slotted 0 left 0 pouch 0 -> 732 core 0 -> 17');
  add(8000, 'Telemetry: zone_exit Rift reason leave deaths 0');
  add(8001, 'Telemetry: zone_exit clock (r78) seconds 8 game_s 7 wall_s 8');
  add(9000, 'Telemetry: zone_exit Riftmap reason leave deaths 0');
  add(9000, 'Telemetry: zone_exit clock (r78) seconds 900 game_s 900 wall_s 900');
  assert.equal(session.visits.length, 1);
  assert.equal(session.visits[0].seconds, 8);
  assert.deepEqual(
    session.lootEvents.filter((e) => e.type === 'sigil').map((e) => e.sigilKey),
    ['hoard.4.Ground', 'hoard.4.raiders'],
  );
  assert.deepEqual(session.visits[0].pickups, {
    sigilNames: { 'Sigil of Hoard · IV': 3 },
    sigilVariants: { 'hoard.4.Ground': 1, 'hoard.4.raiders': 2 },
    start: 0,
    usedCount: 0,
    coins: {},
    valuedItems: { 'Core Sigil': 1, 'Sigil of Hoard · IV': 3 },
    sigils: 3,
    core: 1,
    reveals: 0,
  });
});

test('gold dropped in a visit counts personal host drops once, independently of collection and trades', () => {
  const session = {};
  const add = (msg) => recordVisit(session, 'LogBrokenOath: ' + msg, () => 1000);
  const drop = 'Display: COOP: my drop 4 637 from the host';
  add(drop);
  add('Display: TelLevel96: zone_enter L_Zone_Rift');
  add(drop);
  add(drop);
  add('Display: UXQ r60: Dragonling grabs 637 gold - pickup_gold');
  add('Display: Pouch79: gold 10 -> 647 (+637)');
  add('Telemetry: zone_exit Rift reason leave deaths 0');
  add(drop);
  add('Telemetry: zone_exit clock (r78) seconds 8 game_s 7 wall_s 8');
  assert.equal(session.visits[0].pickups.goldDropped, 1274);
});

test('selecting the next map preserves the current map and its earnings until exit', () => {
  const session = {};
  let at = 0;
  const add = (msg) => recordVisit(session, 'LogBrokenOath: ' + msg, () => at++);
  const enter = 'Display: TelLevel72: zone_enter L_Zone_Rift';
  const finish = () => {
    add('Telemetry: zone_exit Rift reason leave deaths 0');
    add('Telemetry: zone_exit clock (r78) seconds 8 game_s 7 wall_s 8');
  };
  add(enter);
  add("Display: Zone: SetZone 'The Bulwark' (rift): 52 packs");
  add('Display: UXQ r60: Dragonling grabs 177 gold - pickup_gold');
  add(
    'Display: Rift: entering The Pit (desert_ruins, broad_hollows, RL 200 / ML 84, seed 1953380642)',
  );
  add('Display: CorePress89: entered at pressure 6 (top 5, Core-touched x11.40, reds x1.72)');
  finish();
  add(enter);
  add('Display: UXQ r60: Dragonling grabs 100 gold - pickup_gold');
  finish();
  const [a, b] = session.visits.map((v) => v.pickups);
  assert.deepEqual(
    [a.zone, a.goldPicked, a.corePressure, b.zone, b.goldPicked, b.corePressure.pressure],
    ['The Bulwark', 177, undefined, 'The Pit', 100, 6],
  );
});

test('keep one measured Guardian kill inside its Rift even when the displayed clock rounds to zero', () => {
  const session = {};
  const add = (ms, msg) => recordVisit(session, 'LogBrokenOath: ' + msg, () => ms);
  const kill =
    'Display: Clock92: guardian_fight mountain_king kill | engaged 0.0 s, first hit 0.0 s ago | dealt 3089 = 6178 dps (hero_dps 0)';
  add(0, kill);
  add(1, 'Display: SigTel96: Rift start slotted 0 pouch 0 core 0');
  add(1000, kill);
  add(1000, kill);
  add(8000, 'Telemetry: zone_exit Rift reason leave deaths 0');
  add(8001, kill);
  add(8002, 'Telemetry: zone_exit clock (r78) seconds 8 game_s 7 wall_s 8');
  assert.deepEqual(session.visits[0].pickups.guardianFights, [
    { at: 1000, boss: 'mountain_king', seconds: 0, damage: 3089, dps: 6178 },
  ]);
});

test('direct travel between two Tundra runs records each exit and its own gold', () => {
  const session = {};
  let at = 0;
  const add = (msg) => recordVisit(session, 'LogBrokenOath: ' + msg, () => at++);
  for (const [seconds, gold] of [
    [37, 177],
    [52, 100],
  ]) {
    add('Display: TelLevel72: zone_enter L_Zone_Rift');
    add("Display: Zone: SetZone 'The Tundra Desert' (rift): 52 packs");
    add('Display: UXQ r60: Dragonling grabs ' + gold + ' gold - pickup_gold');
    add('Telemetry: zone_exit Rift reason leave deaths 0');
    add('Telemetry: zone_exit clock (r78) seconds ' + seconds + ' wall_s ' + seconds);
  }
  assert.deepEqual(
    session.visits.map((visit) => [visit.pickups.zone, visit.seconds, visit.pickups.goldPicked]),
    [
      ['The Tundra Desert', 37, 177],
      ['The Tundra Desert', 52, 100],
    ],
  );
});

test('sigil effects supply a missing count and preserve a recorded start count of zero', () => {
  for (const previous of [undefined, 0]) {
    const session = { visit: { start: 0, usedCount: previous } };
    recordVisit(
      session,
      "LogBrokenOath: Display: Sigil: the run's juice (4 sigils): quantity +40%",
      () => 1,
    );
    assert.equal(session.visit.usedCount, previous ?? 4);
    assert.equal(session.visit.sigilEffects, 'quantity +40%');
  }
});

test('announcing the next Core before the previous exit preserves both visits', () => {
  const session = {};
  let at = 100;
  const add = (msg) => recordVisit(session, 'LogBrokenOath: ' + msg, () => ++at);
  const announce = (seed) =>
    add(
      'Display: Rift: entering The Core (core_gravewatch, map, RL 200 / ML 84, seed ' + seed + ')',
    );
  const enter = () => add('Display: TelLevel72: zone_enter L_Zone_Rift');
  const exit = (seconds) => {
    add('Telemetry: zone_exit Rift reason leave deaths 0');
    add('Telemetry: zone_exit clock (r78) seconds ' + seconds + ' wall_s ' + seconds);
  };
  announce(101);
  enter();
  add('Display: UXQ r60: Dragonling grabs 11 gold - pickup_gold');
  announce(102);
  exit(42);
  enter();
  add('Display: UXQ r60: Dragonling grabs 23 gold - pickup_gold');
  exit(61);
  assert.deepEqual(
    session.visits.map(({ seconds, pickups }) => [pickups.zone, seconds, pickups.goldPicked]),
    [
      ['The Core', 42, 11],
      ['The Core', 61, 23],
    ],
  );
});
