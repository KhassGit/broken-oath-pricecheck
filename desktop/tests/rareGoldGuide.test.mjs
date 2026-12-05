import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findGuides, translate } from '../guides/catalog.mjs';
import { rareGoldGuide } from '../guides/rareGoldGuide.mjs';

test('rare-to-gold guide keeps the inclusive RL threshold and qualified effect searchable', () => {
  for (const query of ['RL 150', 'rare gold', 'редкие золото', 'loot filter salvage']) {
    assert.equal(findGuides([rareGoldGuide], 'loot', 'sources', query)[0], rareGoldGuide);
  }
  const [loot, filter, bag] = rareGoldGuide.paragraphs.map((text) => translate(text, 'en'));
  assert.match(loot, /most rare gear drops.*Rupture Level 150 and above/);
  assert.match(loot, /Some rares still drop as items/);
  assert.match(loot, /do not give a conversion percentage or list exceptions/);
  assert.match(filter, /existing drops/);
  assert.match(bag, /in your bag.*salvage it for materials/);
  for (const value of [rareGoldGuide.title, ...rareGoldGuide.headings, ...rareGoldGuide.paragraphs])
    assert.equal(value.split('|').filter(Boolean).length, 4);
  assert.ok(readFileSync(new URL('../public/' + rareGoldGuide.imageSrc, import.meta.url)).length);
});
