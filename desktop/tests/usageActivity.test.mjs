import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import usage from '../personal/usage.cjs';

test('background views do not count as usage; actions dedupe by Moscow date and stop on opt-out', async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'usage-activity-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(
    path.join(dir, 'usage.json'),
    JSON.stringify({ enabled: true, id: 'test', telemetryRevision: 3 }),
  );
  const jobs = new Map(),
    handles = new Map(),
    events = new Map(),
    ipc = new Map();
  t.mock.method(globalThis, 'setInterval', (fn) => {
    jobs.set(fn.name, fn);
    return { unref() {} };
  });
  t.mock.method(globalThis, 'setTimeout', () => ({ unref() {} }));
  let now = Date.parse('2026-12-05T20:59:58Z');
  t.mock.method(Date, 'now', () => now);
  const reports = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (new URL(url).pathname === '/heartbeat') reports.push(JSON.parse(opts.body));
    return new Response(null, { status: 204 });
  });
  const scans = usage.startUsage(
    {
      on: (name, fn) => events.set(name, fn),
      getPath: () => dir,
      getVersion: () => '1.4.229',
      isPackaged: true,
    },
    { handle: (name, fn) => handles.set(name, fn), on: (name, fn) => ipc.set(name, fn) },
    false,
  );
  const send = jobs.get('send');
  ipc.get('usage-view')(null, 'home');
  await events.get('rift-visit-recorded')(); // A historical catch-up notification.
  await send();
  assert.equal(reports.at(-1).activityDays, undefined);
  const midnight = now + 2000;
  ipc.get('usage-action')();
  now++;
  ipc.get('usage-action')();
  now = midnight;
  scans(true);
  await send();
  const timestamps = Object.values(reports.at(-1).activityDays);
  assert.deepEqual(timestamps, [midnight - 2000, midnight]);
  await send();
  assert.deepEqual(Object.values(reports.at(-1).activityDays), timestamps);
  handles.get('usage-setting')(null, false);
  now++;
  ipc.get('usage-action')();
  await send();
  assert.equal(reports.length, 3);
  handles.get('usage-setting')(null, true);
  await send();
  assert.equal(reports.at(-1).activityDays, undefined);
});
