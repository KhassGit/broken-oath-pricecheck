import assert from 'node:assert/strict';
import test from 'node:test';
import { createRiftHistoryClock, updateRiftHistoryStamp } from '../personal/riftHistoryClock.mjs';

test('admin converts only confirmed instants and labels raw log time', () => {
  const at = Date.parse('2026-12-05T03:37:00Z');
  const admin = createRiftHistoryClock('en', true);
  const local = createRiftHistoryClock('en', false);
  assert.match(admin.format({ at }), /03:37.*source time zone unverified/);
  assert.match(admin.format({ at, reportAt: at }), /06:37/);
  assert.doesNotMatch(admin.format({ at, reportAt: at }), /unverified/);
  assert.match(admin.format({ at, reportAt: 0 }), /03:37.*unverified/);
  assert.match(local.format({ at, reportAt: at }), /03:37/);
  assert.doesNotMatch(local.format({ at, reportAt: at }), /unverified/);
  assert.match(
    createRiftHistoryClock('ru', true).format({ at }),
    /03:37.*часовой пояс не подтверждён/,
  );
});

test('same-clock duplicate loot rows keep the confirmed timestamp', () => {
  const at = Date.parse('2026-12-05T03:37:00Z');
  const group = { at };
  updateRiftHistoryStamp(group, { at, reportAt: at - 10800000 });
  updateRiftHistoryStamp(group, { at });
  assert.equal(group.reportAt, at - 10800000);
  updateRiftHistoryStamp(group, { at: at + 1000 });
  assert.equal(group.at, at + 1000);
  assert.equal(group.reportAt, undefined);
});
