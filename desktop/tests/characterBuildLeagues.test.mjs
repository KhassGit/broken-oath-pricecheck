import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { basename } from 'node:path';
import { test } from 'node:test';
import saves from '../personal/gvas.cjs';
import builds from '../personal/characterBuild.cjs';

test('same-name builds are selected by actual game league and never attributed by name alone', async (t) => {
  const leagueIds = ['am1-sc-trade', 'am2-sc-trade'];
  const records = new Map(
    [...leagueIds, 'unknown-x'].map((league, i) => [
      'BO_Char_' + String(i).repeat(32) + '.sav',
      { Summary: { League: league, Name: 'SameHero', ClassId: 'Mage', Level: 91 + i } },
    ]),
  );
  const reads = t.mock.method(fs, 'readdir', async () => [...records.keys()]);
  t.mock.method(fs, 'stat', async () => ({ size: 10, mtimeMs: 100 }));
  t.mock.method(fs, 'readFile', async (name) => basename(name));
  t.mock.method(saves, 'parse', (file) => ({ props: { Record: records.get(file) } }));
  const hero = { name: 'SameHero', role: 'Mage' };
  assert.equal(await builds.characterBuild('profile', hero, undefined, leagueIds), undefined);
  assert.equal(reads.mock.callCount(), 0);
  for (const [i, id] of leagueIds.entries()) {
    const found = await builds.characterBuild('profile', hero, id, leagueIds);
    assert.equal(found.build.gameLeague, id);
    assert.equal(found.build.level, 91 + i);
  }
  assert.equal(
    (await builds.characterBuild('profile', hero, 'unknown-x', leagueIds)).build.gameLeague,
    undefined,
  );
});
