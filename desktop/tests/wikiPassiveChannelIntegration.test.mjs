import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import wiki from '../wiki-data.cjs';
import exporter from '../../scripts/wiki-passive-snapshot.cjs';

const origin = 'http://127.0.0.1:8898/fixture/';
const tree = {
  nodes: [
    {
      Id: 'north',
      Name: 'North',
      Region: 'Start',
      Kind: 'Keystone',
      Text: 'More Life.',
      Mods: [{ Stat: 'Life', Value: 12, Tags: [], Mode: 'Flat' }],
    },
  ],
};
const index = (hotfix) => ({
  schema: 2,
  game_build: 102,
  patch: '102',
  hotfix,
  build_pending: false,
  game_data_updated_at: '2026-12-04T16:17:59Z',
  data_hash: '0123456789abcdef',
  files: ['passive_tree.json'],
});
const version = { schema: 1, game_data: { game_build: 102, patch: '102' } };
const fixtures = (hotfix) => async (url) =>
  Response.json(
    url.endsWith('index.json') ? index(hotfix) : url.endsWith('version.json') ? version : tree,
  );
const routes = (dir, fetcher, channelOrigin) => {
  const handlers = new Map();
  wiki.registerWikiData({ handle: (...args) => handlers.set(...args) }, dir, fetcher, {
    channelOrigin,
  });
  return handlers.get('public-wiki-passives');
};

test('default uses official API only; injected channel preserves public source and offline cache', async (t) => {
  const dir = await fs.mkdtemp(join(tmpdir(), 'oath-wiki-ipc-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const snapshot = await exporter.makeSnapshot(fixtures(2));
  let local = true;
  let direct = true;
  let directHotfix = 1;
  let touched = 0;
  const fetcher = async (target) => {
    const url = String(target);
    if (!url.startsWith(origin)) {
      assert.ok(url.startsWith('https://api.playbrokenoath.com/'));
      if (!direct) throw Error('offline');
      return fixtures(directHotfix)(url);
    }
    touched++;
    if (!local) throw Error('offline');
    return url.endsWith('manifest.json')
      ? Response.json(snapshot.manifest)
      : new Response(snapshot.payload);
  };
  const defaultWiki = await routes(dir, fetcher)();
  assert.equal(touched, 0);
  assert.equal(defaultWiki.hotfix, 1);
  assert.equal(defaultWiki.channelSnapshot, undefined);
  const channelWiki = await routes(dir, fetcher, origin)();
  assert.equal(channelWiki.hotfix, 2);
  assert.equal(channelWiki.channelSnapshot, true);
  assert.equal(channelWiki.nodes[0].id, 'north');
  assert.equal(channelWiki.passives.Life[0][4], 12);
  local = false;
  direct = false;
  const offline = await routes(dir, fetcher, origin)();
  assert.equal(offline.channelSnapshot, true);
  assert.equal(offline.hotfix, 2);
  assert.equal(offline.cached, true);
  direct = true;
  directHotfix = 3;
  const newest = await routes(dir, fetcher, origin)();
  assert.equal(newest.hotfix, 3);
  assert.equal(newest.channelSnapshot, undefined);
});
