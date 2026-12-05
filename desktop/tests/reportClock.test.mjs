import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  extendReportClock,
  gameClockAnchor,
  historyReportSession,
  verifiedReportInstant,
} from '../personal/reportClockEvidence.cjs';
import { identifyReportClock, localInstants, reportInstant } from '../personal/reportClock.cjs';

const stamp = (value) => Date.parse(value + 'Z');

test('converts source zones with either sign, half-hours and 45-minute offsets', () => {
  const wall = stamp('2026-12-05T00:01:00');
  const cases = [
    ['UTC', '2026-12-05T00:01:00'],
    ['Europe/Moscow', '2026-12-04T21:01:00'],
    ['America/Los_Angeles', '2026-12-05T08:01:00'],
    ['Asia/Kolkata', '2026-12-04T18:31:00'],
    ['Asia/Kathmandu', '2026-12-04T18:16:00'],
    ['Pacific/Chatham', '2026-12-04T10:16:00'],
  ];
  for (const [zone, iso] of cases) {
    const expected = stamp(iso);
    assert.deepEqual(localInstants(wall, zone), [expected], zone);
    assert.equal(
      reportInstant(wall, identifyReportClock(wall, expected, zone, expected)),
      expected,
      zone,
    );
  }
});

test('applies the offset for the date of the event, not the current offset', () => {
  const zone = 'America/New_York';
  const winter = stamp('2026-01-05T12:00:00');
  const summer = stamp('2026-07-05T12:00:00');
  const clock = identifyReportClock(winter, winter + 5 * 3600000, zone, winter + 5 * 3600000);
  assert.equal(reportInstant(summer, clock), stamp('2026-07-05T16:00:00'));
  const fold = stamp('2026-11-01T01:30:00');
  assert.equal(localInstants(fold, zone).length, 2);
  assert.equal(reportInstant(fold, clock), undefined);
  const gap = stamp('2026-03-08T02:30:00');
  assert.deepEqual(localInstants(gap, zone), []);
  assert.equal(reportInstant(gap, clock), undefined);
});

test('leaves absolute inputs and unverified historic clocks alone', () => {
  const utc = stamp('2026-12-05T12:00:00');
  const clock = identifyReportClock(utc, utc, 'Pacific/Chatham', utc);
  assert.equal(reportInstant(utc, clock), utc);
  assert.equal(identifyReportClock(utc, utc, 'Europe/Moscow', utc + 3600000), null);
  assert.equal(identifyReportClock(utc, utc + 1800000, 'Europe/Moscow', utc + 1800000), null);
  assert.equal(reportInstant(utc, null), undefined);
  assert.equal(reportInstant(0, clock), undefined);
  const london = identifyReportClock(utc, utc, 'Europe/London', utc);
  assert.equal(reportInstant(stamp('2026-07-05T12:00:00'), london), undefined);
});

test('marks only epochs inside independently observed log windows', () => {
  const local = { basis: 'local', zone: 'Asia/Kathmandu' };
  const t = stamp('2026-12-05T00:01:00');
  const firstWrite = stamp('2026-12-04T18:16:00');
  const session = { end: t };
  assert.equal(extendReportClock(session, { wall: t, written: firstWrite, clock: local }), true);
  assert.equal(verifiedReportInstant(t - 1, session), undefined);
  assert.equal(
    extendReportClock(session, { wall: t + 30000, written: firstWrite + 30000, clock: local }),
    false,
  );
  session.end = t + 30000;
  assert.equal(
    extendReportClock(session, { wall: session.end, written: firstWrite + 30000, clock: local }),
    true,
  );
  session.end = t + 600000;
  assert.equal(
    extendReportClock(session, { wall: session.end, written: firstWrite + 600000, clock: local }),
    true,
  );
  assert.equal(verifiedReportInstant(t + 300000, session), undefined);
  assert.equal(verifiedReportInstant(t + 5000, session), firstWrite + 5000);
});

test('serializes an absolute time without altering legacy rows, league, or match keys', () => {
  const t = stamp('2026-12-05T00:01:00');
  const legacy = { at: t - 86400000, pickup: 1 };
  const recent = { at: t, start: t - 300000, seconds: 300, pickups: { gold: 3 } };
  const session = {
    gameLeague: 'am2-sc-trade',
    visits: [legacy, recent],
    clearReports: [{ at: t, drops: 2 }],
    lootEvents: [{ at: t, start: recent.start, n: 1 }],
    reportClockWindows: [{ start: t, end: t, clock: { basis: 'local', zone: 'Europe/Moscow' } }],
  };
  const before = structuredClone(session);
  const projected = historyReportSession(session);
  assert.deepEqual(projected.visits[0], legacy);
  assert.deepEqual(projected.visits[1], { ...recent, reportAt: t - 10800000 });
  assert.equal(projected.clearReports[0].reportAt, t - 10800000);
  assert.equal(projected.lootEvents[0].start, recent.start);
  assert.equal(projected.lootEvents[0].reportAt, t - 10800000);
  assert.deepEqual(session, before);
});

test('anchors a fresh appended log without using an incomplete final line', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'oath-report-clock-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'fixture.log');
  const instant = Math.floor(Date.now() / 1000) * 1000;
  const wall = instant + (5 * 60 + 45) * 60000;
  const stamp = new Date(wall).toISOString().replaceAll('-', '.').replace('T', '-');
  const prefix = stamp.replace(/:(\d{2}):(\d{2})\.(\d{3})Z/, '.$1.$2:$3');
  await fs.writeFile(file, 'fixture header\n');
  await fs.appendFile(file, '[' + prefix + '] recorded event\n[unfinished');
  const mtime = new Date(instant);
  await fs.utimes(file, mtime, mtime);
  const anchor = await gameClockAnchor(file, 'Asia/Kathmandu');
  assert.equal(anchor.wall, wall);
  assert.equal(anchor.written, instant);
  assert.equal(reportInstant(anchor.wall, anchor.clock), instant);
});

test('older confirmed windows are not lost when a sparse watch keeps running', () => {
  const zone = 'Asia/Kathmandu';
  const base = stamp('2026-12-05T00:01:00');
  const offset = (5 * 60 + 45) * 60000;
  const session = {};
  for (let i = 0; i < 80; i++) {
    const wall = base + i * 180000;
    session.end = wall;
    assert.equal(
      extendReportClock(session, { wall, written: wall - offset, clock: { basis: 'local', zone } }),
      true,
    );
  }
  assert.equal(verifiedReportInstant(base, session), base - offset);
});

test('confirms a fresh rift exit before the last line without assigning a time to older history', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'oath-report-burst-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'fixture.log');
  const instant = Math.floor(Date.now() / 1000) * 1000;
  const offset = (5 * 60 + 45) * 60000;
  const wall = instant + offset;
  function line(at, description) {
    const prefix = new Date(at).toISOString().replaceAll('-', '.').replace('T', '-');
    return '[' + prefix.replace(/:(\d{2}):(\d{2})\.(\d{3})Z/, '.$1.$2:$3') + '] ' + description;
  }
  const exit = wall - 320;
  const stale = wall - 10000;
  const rows = [
    line(stale, 'older Rift exit'),
    line(exit, 'Rift exit'),
    line(wall, 'next line flushed with the exit'),
    '[unfinished',
  ];
  await fs.writeFile(file, rows.join('\n'));
  await fs.utimes(file, new Date(instant), new Date(instant));
  const anchor = await gameClockAnchor(file, 'Asia/Kathmandu');
  assert.equal(anchor.start, exit);
  assert.equal(anchor.wall, wall);
  const recent = { at: exit, start: exit - 5000, seconds: 5 };
  const old = { at: stale };
  const session = { start: stale, end: wall, visits: [old, recent] };
  assert.equal(extendReportClock(session, anchor), true);
  assert.deepEqual(historyReportSession(session).visits, [
    old,
    { ...recent, reportAt: exit - offset },
  ]);
  assert.equal(session.visits[1].reportAt, undefined);

  const newSegment = { start: wall, end: wall, visits: [recent] };
  assert.equal(extendReportClock(newSegment, anchor), true);
  assert.equal(verifiedReportInstant(exit, newSegment), undefined);
});
