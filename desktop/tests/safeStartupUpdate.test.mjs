import test from 'node:test';
import assert from 'node:assert/strict';
import startup from '../personal/safeStartupUpdate.cjs';

const { updateBeforeOpen } = startup;
const info = { version: '1.4.235' };
function fixture(overrides = {}) {
  const calls = [];
  const result = {
    isUpdateAvailable: true,
    updateInfo: info,
    cancellationToken: { cancel: () => calls.push('cancel') },
  };
  return {
    calls,
    result,
    config: {
      check: async () => (calls.push('check'), result),
      shouldAttempt: (item) => (assert.equal(item, info), calls.push('eligible'), true),
      download: async (match, onProgress) => {
        assert.equal(match, result);
        calls.push('download');
        onProgress({ percent: 45 });
      },
      restart: (item) => (assert.equal(item, info), calls.push('restart'), true),
      progress: ({ percent, installing }) => {
        calls.push(installing ? 'installing' : (percent ?? 'progress'));
      },
      ...overrides,
    },
  };
}

test('fresh launch checks then downloads even without a prepared cache and restarts before opening', async () => {
  const { config, calls } = fixture();
  assert.equal(await updateBeforeOpen(config), true);
  assert.deepEqual(calls, [
    'check',
    'eligible',
    'progress',
    'download',
    45,
    'installing',
    'restart',
  ]);
});
test('opens normally when current, offline, already attempted, or download fails', async () => {
  for (const changes of [
    { check: async () => ({ isUpdateAvailable: false }) },
    {
      check: async () => {
        throw Error('offline');
      },
    },
    { shouldAttempt: () => false },
    {
      download: async () => {
        throw Error('interrupted');
      },
    },
    { restart: () => false },
  ]) {
    const { config, calls } = fixture(changes);
    assert.equal(await updateBeforeOpen(config), false);
    assert.ok(!calls.includes('restart'));
  }
});
test('a late manifest does not download or restart after the app has opened', async () => {
  let complete;
  const { config, calls, result } = fixture({
    checkMs: 20,
    check: () => new Promise((resolve) => (complete = resolve)),
  });
  assert.equal(await updateBeforeOpen(config), false);
  complete(result);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(calls, []);
});
test('download timeout cancels and can never restart the already open app', async () => {
  let complete, report;
  const { config, calls } = fixture({
    idleMs: 20,
    download: (_update, progress) => {
      report = progress;
      return new Promise((resolve) => (complete = resolve));
    },
  });
  assert.equal(await updateBeforeOpen(config), false);
  report({ percent: 100 });
  complete();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(calls, ['check', 'eligible', 'progress', 'cancel']);
});

test('a build link during download cancels the startup update instead of starting a restart', async () => {
  const request = new AbortController();
  let complete, markStarted;
  const started = new Promise((resolve) => (markStarted = resolve));
  const { config, calls } = fixture({
    signal: request.signal,
    download: () => {
      markStarted();
      return new Promise((resolve) => (complete = resolve));
    },
  });
  const result = updateBeforeOpen(config);
  await started;
  request.abort();
  assert.equal(await result, false);
  complete();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(calls, ['check', 'eligible', 'progress', 'cancel']);
});
test('main attaches build navigation before starting the updater', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../main.cjs', import.meta.url), 'utf8');
  const listener = source.indexOf("app.on('second-instance'");
  const updater = source.indexOf(
    'await updater.startup(app, progress.show, startupNavigation.signal)',
  );
  const dispatch = source.indexOf('const initialLaunch = pendingBuildLink || process.argv');
  assert.ok(listener >= 0 && updater > listener && dispatch > updater);
  assert.match(
    source.slice(listener, updater),
    /pendingBuildLink = args;\s*(?:\/\/[^\n]*\n\s*)?startupNavigation\.abort\(\)/,
  );
});
