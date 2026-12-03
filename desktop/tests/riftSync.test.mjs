import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import usage from '../personal/usage.cjs';

test('Rift sync sends visits before prices arrive and refreshes the same visits with quotes', async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'rift-sync-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(
    path.join(dir, 'usage.json'),
    JSON.stringify({ enabled: true, id: 'test', telemetryRevision: 3 }),
  );
  const jobs = new Map();
  t.mock.method(globalThis, 'setInterval', (fn) => {
    jobs.set(fn.name, fn);
    return { unref() {} };
  });
  t.mock.method(globalThis, 'setTimeout', () => ({ unref() {} }));
  const reports = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (new URL(url).pathname === '/rift-history')
      reports.push(JSON.parse(gunzipSync(options.body)));
    return new Response(null, { status: 204 });
  });
  const app = { getPath: () => dir, getVersion: () => '1.0', isPackaged: true };
  const handlers = { handle() {}, on() {} };
  let snapshot = null;
  usage.startUsage(
    app,
    handlers,
    false,
    undefined,
    undefined,
    undefined,
    undefined,
    () => snapshot,
  );
  const sync = jobs.get('sendHistory');
  await sync();
  assert.equal(reports.length, 0);
  snapshot = { hero: 'Ranger', sessions: [{ visits: [{ at: 123 }] }], lootQuotes: {} };
  await sync();
  assert.deepEqual(reports, [snapshot]);
  snapshot = { ...snapshot, quoteDate: '2026-12-03', lootQuotes: { coins: {} } };
  await sync();
  await sync();
  assert.equal(reports.length, 2);
  assert.deepEqual(reports[1], snapshot);
});
