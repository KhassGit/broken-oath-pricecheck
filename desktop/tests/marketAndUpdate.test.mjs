import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import startup from '../personal/safeStartupUpdate.cjs';
import parser from '../personal/mapFarm.cjs';

test('a critical update supersedes a regular one but never forces a restart during a session', async () => {
  const updater = new EventEmitter(),
    downloads = [],
    installed = [],
    states = [],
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
  const action = api.setup(
    (state) => states.push(state),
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
  assert.equal(updater.autoInstallOnAppQuit, false);
  assert.deepEqual(installed, []);
  assert.equal(states.at(-1).version, '3.0.0');
  assert.equal(states.at(-1).action, 'install');
  action('install');
  assert.deepEqual(installed, ['3.0.0']);
});

test('installed app startup downloads with its normal updater and relaunches without probing the game', async () => {
  const calls = [];
  const api = {};
  const updater = new EventEmitter();
  const marker = '/fixture/profile/startup-update-3.0.0.attempted';
  const token = { cancel: () => assert.fail('Unexpected cancellation') };
  let wroteMarker = false;
  updater.checkForUpdates = async () => (
    calls.push('check'),
    {
      isUpdateAvailable: true,
      updateInfo: { version: '3.0.0' },
      cancellationToken: token,
    }
  );
  updater.downloadUpdate = async (receivedToken) => {
    assert.equal(receivedToken, token);
    calls.push('download');
  };
  updater.install = (...args) => (
    assert.deepEqual(args, [true, true]),
    calls.push('install'),
    true
  );
  runInNewContext(readFileSync(new URL('../updater-source.cjs', import.meta.url), 'utf8'), {
    exports: api,
    process: { platform: 'win32' },
    require(id) {
      if (id === 'electron-updater') return { autoUpdater: updater };
      if (id.endsWith('safeStartupUpdate.cjs')) return startup;
      if (id.endsWith('gameRunning.cjs'))
        return {
          probeBrokenOath: () => assert.fail('Startup must not probe or control Broken Oath'),
        };
      if (id === 'node:path')
        return {
          join: (...parts) => parts.join('/'),
          dirname: (file) => file.slice(0, file.lastIndexOf('/')),
        };
      if (id === 'node:fs')
        return {
          lstatSync(file) {
            if (file === '/fixture/program/Uninstall oath.tools.exe') return { isFile: () => true };
            assert.equal(file, marker);
            return wroteMarker ? {} : undefined;
          },
          writeFileSync(file, content, options) {
            assert.equal(file, marker);
            assert.equal(content, '');
            assert.equal(options.flag, 'wx');
            wroteMarker = true;
          },
        };
      assert.fail('Unexpected import: ' + id);
    },
  });
  const app = {
    isPackaged: true,
    getPath: (key) =>
      ({ exe: '/fixture/program/oath.tools.exe', userData: '/fixture/profile' })[key],
    quit: () => calls.push('quit'),
  };
  assert.equal(await api.startup(app), true);
  assert.deepEqual(calls, ['check', 'download', 'install', 'quit']);
  assert.equal(await api.startup(app), false);
  assert.deepEqual(calls, ['check', 'download', 'install', 'quit', 'check']);
});

test('genuine tray quit verifies the game is closed before installing without relaunch', async () => {
  for (const status of ['closed', 'running', 'unknown']) {
    const updater = new EventEmitter(),
      installs = [],
      quits = [],
      api = {};
    updater.checkForUpdates = async () => ({
      isUpdateAvailable: true,
      updateInfo: { version: '2' },
    });
    updater.downloadUpdate = async () => {};
    updater.install = (...args) => installs.push(args);
    runInNewContext(readFileSync(new URL('../updater-source.cjs', import.meta.url), 'utf8'), {
      exports: api,
      require: (id) =>
        id.endsWith('gameRunning.cjs')
          ? { probeBrokenOath: async () => status }
          : { autoUpdater: updater },
      setInterval() {
        return { unref() {} };
      },
      AbortController,
      setTimeout,
      clearTimeout,
      console,
    });
    const action = api.setup(
      () => {},
      '1',
      (install) => {
        quits.push('quit');
        install?.();
      },
    );
    await new Promise((resolve) => setImmediate(resolve));
    action('quit');
    action('quit');
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(quits, ['quit']);
    assert.deepEqual(installs, status === 'closed' ? [[true, false]] : []);
  }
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
