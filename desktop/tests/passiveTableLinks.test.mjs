import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compactPassiveLayout, passiveMap } from '../guides/passiveMap.mjs';
import {
  passiveSourceKey,
  passiveSourceTargets,
  passiveWikiEntries,
} from '../guides/passiveWikiEntries.mjs';

const read = (file) => JSON.parse(readFileSync(new URL('../guides/' + file, import.meta.url)));
const nodes = read('passiveWikiNodes.json');
const version = read('passiveStatSourcesVersion.json');

test('real bleed rows map to their node page, including tags and multiple modifiers', () => {
  const targets = passiveSourceTargets(passiveWikiEntries(nodes, version));
  const get = (name, region, stat, mode, tags, value) =>
    targets(passiveSourceKey(name, region, stat, mode, tags, value), name, region).map(
      (entry) => entry.id,
    );
  assert.deepEqual(
    get('A Thousand Wounds', 'Samurai', 'Feed85Ail_RepeatIndex', 'Flat', ['Melee', 'Bleed'], 1.88),
    ['passive-key86_thousand_wounds'],
  );
  assert.deepEqual(get('Crimson Edge', 'Samurai', 'BleedChance', 'Flat', [], 20), [
    'passive-crimson_edge_n0',
  ]);
  assert.deepEqual(get('Crimson Edge', 'Samurai', 'BleedDamage', 'Inc', [], 30), [
    'passive-crimson_edge_n0',
  ]);
  assert.deepEqual(get('Crimson Edge', 'Warrior', 'BleedDamage', 'Inc', [], 30), []);
  assert.deepEqual(get('Glass Cannon', 'Mage', 'Damage', 'More', ['Spell'], 12), [
    'passive-glass_cannon',
  ]);
});
test('same-name nodes are isolated by branch; a grouped row can offer multiple exact pages', () => {
  const row = { name: 'Test', kind: 'Small', region: 'Mage', mods: [['Int', 'Flat', '', 3]] };
  const entries = passiveWikiEntries(
    [
      { ...row, id: 'alpha' },
      { ...row, id: 'test-copy' },
      { ...row, id: 'bravo', kind: 'Notable' },
      { ...row, id: 'charlie', region: 'Ranger' },
    ],
    version,
  );
  const target = passiveSourceTargets(entries);
  const get = (region, value = 3) =>
    target(passiveSourceKey('Test', region, 'Int', 'Flat', [], value), 'Test', region).map(
      (entry) => [entry.id, entry.passiveNodeId],
    );
  assert.deepEqual(get('Mage'), [
    ['passive-alpha', 'alpha'],
    ['passive-alpha', 'test-copy'],
    ['passive-bravo', 'bravo'],
  ]);
  assert.deepEqual(get('Ranger'), [['passive-charlie', 'charlie']]);
  assert.deepEqual(get('Ranger', 9), []);
  assert.deepEqual(get('Samurai'), []);
});
test('each physical Iron Blood and Thunder node keeps its own map highlight', () => {
  const targets = passiveSourceTargets(passiveWikiEntries(nodes, version));
  const result = targets(
    passiveSourceKey('Iron Blood', 'hub', 'Str', 'Flat', [], 5),
    'Iron Blood',
    'hub',
  );
  assert.deepEqual(
    result.map((entry) => [entry.id, entry.passiveNodeId]),
    [
      ['passive-hub_5', 'hub_5'],
      ['passive-hub_5', 'hub_6'],
    ],
  );
  const graph = read('passiveMapLayout.json').nodes;
  assert.notDeepEqual(
    passiveMap(graph, result[0].passiveNodeId).selected,
    passiveMap(graph, result[1].passiveNodeId).selected,
  );
  const thunder = targets(
    passiveSourceKey('Thunder', 'Mage', 'Damage', 'Inc', ['Lightning'], 8),
    'Thunder',
    'Mage',
  );
  assert.equal(thunder.length, 8);
  assert.equal(new Set(thunder.map((entry) => entry.passiveNodeId)).size, 8);
});

test('the official bundled graph contains every Wiki node; the mini-map accents only the requested ID', () => {
  const graph = read('passiveMapLayout.json').nodes;
  const ids = new Set(graph.map(([id]) => id));
  assert.equal(ids.size, graph.length);
  assert.ok(nodes.every((node) => ids.has(node.id)));
  const layout = compactPassiveLayout([
    { Id: 'north', X: 0, Y: 0, Links: ['south', 'unknown'] },
    { Id: 'south', X: 6, Y: 8, Links: ['north'] },
    { Id: 'east', X: 9, Y: 2, Links: ['north'] },
  ]);
  const map = passiveMap(layout, 'south');
  assert.deepEqual(map.selected, { x: 6, y: 8 });
  assert.equal(map.dots, 'M0 0h.01 M9 2h.01');
  assert.equal(map.lines, 'M0 0L6 8 M9 2L0 0');
  assert.equal(passiveMap(layout, 'unknown'), null);
});
