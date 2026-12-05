import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extendReportClock,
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
