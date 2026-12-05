import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import art from '../local-game-art.cjs';
import { gameArtSrc } from '../gameArtSrc.mjs';

const id = 'i_idol_ancestor';
const url = 'oath-art://catalog/i_idol_ancestor.webp';
const asset = 'BrokenOath/UI/ItemIcons/Face3/T_ICN_idol_ancestor.uasset';
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const vdf = (build, state = '4') =>
  '"installdir" "Broken Oath"\n"buildid" "' + build + '"\n"StateFlags" "' + state + '"\n';

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'oath-art-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const [steamapps, cache, bundled] = ['steamapps', 'cache', 'bundled'].map((p) =>
    path.join(root, p),
  );
  const paks = path.join(steamapps, 'common/Broken Oath/BrokenOath/Content/Paks');
  await mkdir(paks, { recursive: true });
  await mkdir(bundled);
  const steam = path.join(steamapps, 'appmanifest_5452900.acf');
  await writeFile(steam, vdf('101'));
  const toc = Buffer.from('fake current archive index');
  await writeFile(path.join(paks, 'BrokenOath-Windows.utoc'), toc);
  const container = path.join(paks, 'BrokenOath-Windows.ucas');
  await writeFile(container, 'fake current container');
  const stamped = await import('node:fs/promises').then(({ stat }) =>
    stat(container, { bigint: true }),
  );
  const icon = await readFile(
    new URL('../public/market-art/i_idol_ancestor.webp', import.meta.url),
  );
  const sha256 = hash(icon);
  const dir = path.join(cache, '101-' + hash(toc).slice(0, 16));
  const file = id + '-' + sha256.slice(0, 16) + '.webp';
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, file), icon);
  const manifest = path.join(dir, 'manifest.json');
  const fallback = Buffer.from('bundled fallback mocked');
  await writeFile(path.join(bundled, id + '.webp'), fallback);
  const meta = {
    steamBuild: '101',
    tocSha256: hash(toc),
    containerBytes: String(stamped.size),
    containerUpdatedNs: String(stamped.mtimeNs),
    icons: { [id]: { path: asset, sourceHash: 'e'.repeat(64), file, sha256 } },
    uiRevisions: { [asset]: 'e'.repeat(64) },
  };
  await writeFile(manifest, JSON.stringify(meta));
  let handler;
  art.registerGameArt({ handle: (_, fn) => (handler = fn) }, cache, bundled, async () => [
    steamapps,
  ]);
  return {
    lookup: (address = url, method = 'GET') => handler({ url: address, method }),
    icon,
    fallback,
    manifest,
    meta,
    steam,
    container,
    paks,
    dir,
    file,
    cache,
    steamapps,
  };
}

test('routes only supported bundled game IDs and keeps renderer paths stable', () => {
  assert.equal(gameArtSrc('./market-art/i_idol_ancestor.webp', true), url);
  assert.equal(
    gameArtSrc('./market-art/i_idol_ancestor.webp', false),
    './market-art/i_idol_ancestor.webp',
  );
  const unrelated = [
    './market-art/gold.webp',
    './oath.png',
    url,
    'https://other.invalid/i_idol_ancestor.webp',
  ];
  for (const src of unrelated) assert.equal(gameArtSrc(src, true), src);
  assert.equal(art.parseInstalledBuild(vdf('101', '6')), null);
  assert.equal(art.parseInstalledBuild(vdf('101') + vdf('102')), null);
});

test('native endpoint returns an exact current, hash-verified icon and rejects other addresses', async (t) => {
  const { lookup, icon } = await fixture(t);
  const valid = await lookup();
  assert.equal(valid.headers.get('Content-Type'), 'image/webp');
  assert.equal(valid.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(Buffer.from(await valid.arrayBuffer()), icon);
  for (const address of [
    url + '?bad=1',
    url.replace('catalog', 'other'),
    url.replace(id, 'other'),
    url.replace(id, '%2e%2e%2fother'),
  ])
    assert.equal((await lookup(address)).status, 404);
  assert.equal((await lookup(url, 'POST')).status, 404);
});

test('falls back when Steam or cache data changes', async (t) => {
  const { lookup, fallback, steam, manifest, meta, container, dir, file, icon } = await fixture(t);
  const checkFallback = async () =>
    assert.deepEqual(Buffer.from(await (await lookup()).arrayBuffer()), fallback);
  await writeFile(steam, vdf('102'));
  await checkFallback();
  await writeFile(steam, vdf('101'));
  meta.icons[id].file = '../wrong.webp';
  await writeFile(manifest, JSON.stringify(meta));
  await checkFallback();
  meta.icons[id].file = file;
  await writeFile(manifest, JSON.stringify(meta));
  await writeFile(path.join(dir, file), Buffer.concat([icon, Buffer.from('tampered')]));
  await checkFallback();
  await writeFile(path.join(dir, file), icon);
  await writeFile(container, 'different archive even though Steam build number is unchanged');
  await checkFallback();
});

test(
  'falls back rather than reading a symlinked cached asset',
  { skip: process.platform === 'win32' },
  async (t) => {
    const { lookup, fallback, cache, dir, file, icon } = await fixture(t);
    const elsewhere = path.join(cache, 'outside.webp');
    await writeFile(elsewhere, icon);
    await rm(path.join(dir, file));
    await symlink(elsewhere, path.join(dir, file));
    assert.deepEqual(Buffer.from(await (await lookup()).arrayBuffer()), fallback);
  },
);
