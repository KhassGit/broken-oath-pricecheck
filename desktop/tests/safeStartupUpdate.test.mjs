import test from 'node:test';
import assert from 'node:assert/strict';
import startup from '../personal/safeStartupUpdate.cjs';

const { installOnSafeStartup } = startup;
const candidate = { version: '1.4.233' };
function fixture(overrides = {}) {
  const calls = [];
  return {
    calls,
    config: {
      stage: async () => (calls.push('stage'), candidate),
      gameStatus: async () => (calls.push('game'), 'closed'),
      reserve: (item) => (assert.equal(item, candidate), calls.push('reserve'), true),
      install: (item) => (assert.equal(item, candidate), calls.push('install'), true),
      ...overrides,
    },
  };
}

test('installs only a prepared update before the UI starts and the game is closed', async () => {
  const { config, calls } = fixture();
  assert.equal(await installOnSafeStartup(config), true);
  assert.deepEqual(calls, ['stage', 'game', 'reserve', 'install']);
});
test('uncached, corrupt, offline and repeated startup attempts do not run the installer', async () => {
  for (const changes of [
    { stage: async () => null },
    {
      stage: async () => {
        throw Error('unverified cache');
      },
    },
    { reserve: () => false },
  ]) {
    const { config, calls } = fixture(changes);
    assert.equal(await installOnSafeStartup(config), false);
    assert.ok(!calls.includes('install'));
  }
});
test('running, launching or unconfirmed game defers the update without reserving it', async () => {
  for (const state of ['running', 'launching', 'unknown', null]) {
    const { config, calls } = fixture({ gameStatus: async () => state });
    assert.equal(await installOnSafeStartup(config), false);
    assert.deepEqual(calls, ['stage']);
  }
});
test('launch timeout continues normally and prevents late restart even if the probe resolves', async () => {
  let complete;
  let receivedSignal;
  const { config, calls } = fixture({
    budgetMs: 20,
    gameStatus: (signal) => {
      receivedSignal = signal;
      return new Promise((resolve) => (complete = resolve));
    },
  });
  assert.equal(await installOnSafeStartup(config), false);
  assert.equal(receivedSignal.aborted, true);
  complete('closed');
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(calls, ['stage']);
});
