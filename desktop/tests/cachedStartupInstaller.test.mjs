import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import cached from '../personal/cachedStartupInstaller.cjs';

const version = '1.4.233';
const name = 'oath.tools-Setup.exe';
const hash = Buffer.alloc(64, 42).toString('base64');

async function fakeUpdater(t) {
  const pending = await mkdtemp(path.join(tmpdir(), 'oath-update-cache-test-'));
  t.after(() => rm(pending, { recursive: true, force: true }));
  const marker = path.join(pending, 'update-info.json');
  const installer = path.join(pending, name);
  const bytes = 'test data, never an installer executable';
  const info = {
    version,
    files: [{ url: name, sha512: hash, size: Buffer.byteLength(bytes) }],
    path: name,
    sha512: hash,
  };
  await writeFile(marker, JSON.stringify({ fileName: name, sha512: hash }));
  await writeFile(installer, bytes);
  const calls = [];
  const helper = {
    cacheDirForPendingUpdate: pending,
    getUpdateInfoFile: () => marker,
    async getValidCachedUpdateFile(asset) {
      calls.push('hash');
      assert.equal(asset.info.sha512, info.files[0].sha512);
      return installer;
    },
    async setDownloadedFile(file, pkg, official, _asset, filename, save) {
      calls.push('ready');
      assert.equal(file, installer);
      assert.equal(pkg, null);
      assert.equal(official, info);
      assert.equal(filename, name);
      assert.equal(save, false);
    },
  };
  const updater = {
    async getOrCreateDownloadHelper() {
      return helper;
    },
    async checkForUpdates() {
      calls.push('manifest');
      return { isUpdateAvailable: true, updateInfo: info };
    },
    async verifySignature(file) {
      calls.push('signature');
      assert.equal(file, installer);
      return null;
    },
    downloadUpdate() {
      assert.fail('startup must not download installers');
    },
  };
  return { updater, helper, info, calls, marker, installer };
}

const prepare = (updater, installed = '1.4.232', signal = new AbortController().signal) =>
  cached.prepareCachedInstaller(updater, installed, signal);

test('cached installer is staged only after official metadata, cache checksum and signature checks', async (t) => {
  const { updater, info, calls } = await fakeUpdater(t);
  assert.equal(await prepare(updater), info);
  assert.deepEqual(calls, ['manifest', 'hash', 'signature', 'ready']);
});
test('partial cache and invalid cache filename do not query or download anything', async (t) => {
  const { updater, calls, marker, installer } = await fakeUpdater(t);
  await writeFile(marker, JSON.stringify({ fileName: '../other.exe', sha512: hash }));
  assert.equal(await prepare(updater), null);
  await writeFile(marker, JSON.stringify({ fileName: name, sha512: hash }));
  await rm(installer);
  assert.equal(await prepare(updater), null);
  assert.deepEqual(calls, []);
});
test('server-cache mismatch, same version, and invalid bytes never arm the installer', async (t) => {
  const { updater, helper, info, calls } = await fakeUpdater(t);
  assert.equal(await prepare(updater, version), null);
  info.files[0].sha512 = Buffer.alloc(64, 1).toString('base64');
  assert.equal(await prepare(updater), null);
  info.files[0].sha512 = hash;
  helper.getValidCachedUpdateFile = async () => null;
  assert.equal(await prepare(updater), null);
  assert.deepEqual(calls, ['manifest', 'manifest', 'manifest']);
});
test('a late successful manifest never stages the installer', async (t) => {
  const { updater, calls, info } = await fakeUpdater(t);
  const controller = new AbortController();
  updater.checkForUpdates = async () => {
    controller.abort();
    return { isUpdateAvailable: true, updateInfo: info };
  };
  await assert.rejects(prepare(updater, '1.4.232', controller.signal), { name: 'AbortError' });
  assert.deepEqual(calls, []);
});
test('unverified publisher does not arm a staged installer', async (t) => {
  const { updater, calls } = await fakeUpdater(t);
  updater.verifySignature = async () => 'bad signature';
  assert.equal(await prepare(updater), null);
  assert.deepEqual(calls, ['manifest', 'hash']);
});
