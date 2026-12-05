import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findGuides, translate } from '../guides/catalog.mjs';
import { summitGuide } from '../guides/summitGuide.mjs';

test('Summit guide is searchable and separates the seventh and eighth Sigil slots', () => {
  for (const query of ['RT 100', 'Uber Pinnacle', 'eighth Sigil slot', 'восьмой слот']) {
    assert.equal(findGuides([summitGuide], 'mechanics', 'ruptures', query)[0], summitGuide);
  }
  const [summit, entry, unlock] = summitGuide.paragraphs.map((text) => translate(text, 'en'));
  assert.match(summit, /RT 100.*seventh slot/);
  assert.match(entry, /three matching Pinnacle Fragments.*RL 200.*RT 150, not RL 150/);
  assert.match(unlock, /first Uber Pinnacle kill unlocks the eighth Sigil slot/);
  for (const value of [summitGuide.title, ...summitGuide.headings, ...summitGuide.paragraphs])
    assert.equal(value.split('|').filter(Boolean).length, 4);
  assert.ok(readFileSync(new URL('../public/' + summitGuide.imageSrc, import.meta.url)).length);
});
