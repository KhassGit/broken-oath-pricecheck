import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import parser from '../personal/mapFarm.cjs';

test('a ready regular update is superseded by a critical release without a click', async () => {
  const updater = new EventEmitter(),
    downloads = [],
    installed = [],
    api = {};
  let latest = { version: '2.0.0', releaseName: 'Regular' },
    timer;
  updater.checkForUpdates = async () => ({ isUpdateAvailable: true, updateInfo: latest });
  updater.downloadUpdate = async () => downloads.push(latest.version);
  updater.quitAndInstall = () => installed.push(latest.version);
  runInNewContext(readFileSync(new URL('../updater-source.cjs', import.meta.url), 'utf8'), {
    exports: api,
    require: () => ({ autoUpdater: updater }),
    setInterval: (fn) => {
      timer = fn;
      return { unref() {} };
    },
    console,
  });
  api.setup(
    () => {},
    '1.0.0',
    (fn) => fn(),
  );
  await new Promise((resolve) => setImmediate(resolve));
  await timer();
  assert.deepEqual(downloads, ['2.0.0']);
  assert.deepEqual(installed, []);
  latest = { version: '3.0.0', releaseName: '[critical] Fix' };
  await timer();
  await timer();
  assert.deepEqual(downloads, ['2.0.0', '3.0.0']);
  assert.deepEqual(installed, ['3.0.0']);
});

test('confirmed market payouts deduplicate by sale ID and do not enter pickup counters', () => {
  const f = parser.newMap();
  const lines = [
    "SoldName95: sale ae7f2898-89b3-4acc-925a-6b8855f4df9b named 'Dreadcrown' (from listing)",
    'ToastLog: Info Dreadcrown, +1 Rivenstone is already in your gold | ',
  ];
  for (const line of lines) parser.recordMap(f, line, () => 100);
  assert.equal(f.marketSales, undefined);
  const claim = 'Market: claimed 1 deliveries (+0 gold), 0 already paid';
  const pouch = 'Pouch79: rivenstone 5 -> 6 (+1)';
  for (const line of [claim, pouch]) parser.recordMap(f, line, () => 9000);
  assert.equal(f.marketSales, undefined);
  for (const line of [...lines, claim, pouch, ...lines, claim, pouch])
    parser.recordMap(f, line, () => 10000);
  assert.deepEqual(Object.values(f.marketSales), [{ coin: 'rivenstone', amount: 1, at: 10000 }]);
  assert.deepEqual(f.coins, {});
});

test('a failed background check preserves the downloaded installer action', async () => {
  const updater = new EventEmitter();
  const api = {};
  const states = [];
  let tick;
  let installs = 0;
  updater.checkForUpdates = async () => ({ isUpdateAvailable: true, updateInfo: { version: '2' } });
  updater.downloadUpdate = async () => {};
  updater.quitAndInstall = () => installs++;
  runInNewContext(readFileSync(new URL('../updater-source.cjs', import.meta.url), 'utf8'), {
    exports: api,
    require: () => ({ autoUpdater: updater }),
    setInterval(fn) {
      tick = fn;
      return { unref() {} };
    },
    console: { error() {} },
  });
  const action = api.setup(
    (state) => states.push(state),
    '1',
    (install) => install(),
  );
  await new Promise((resolve) => setImmediate(resolve));
  updater.checkForUpdates = async () => {
    const error = new Error('ECONNRESET');
    updater.emit('error', error);
    throw error;
  };
  await tick();
  action('state');
  assert.equal(states.at(-1).action, 'install');
  assert.equal(states.at(-1).version, '2');
  action('install');
  action('install');
  assert.equal(installs, 1);
});
