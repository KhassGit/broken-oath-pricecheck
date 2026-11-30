import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findGuides } from '../guides/catalog.mjs';
const recipes = ['idols', 'equipment'].flatMap((name) =>
  JSON.parse(readFileSync(new URL('../guides/' + name + '.json', import.meta.url), 'utf8')),
);
test('guide search combines category, goal and words across localized recipe fields', () => {
  assert.equal(findGuides(recipes, '', '', '').length, 8);
  assert.equal(findGuides(recipes, 'gear', '', '').length, 2);
  const results = findGuides(recipes, 'idols', 'target', '  ROUGH  идолы ');
  assert.ok(results.some((guide) => guide.recipe === 'Family Infusing'));
  assert.equal(findGuides(recipes, 'gear', '', 'nonexistent').length, 0);
});
