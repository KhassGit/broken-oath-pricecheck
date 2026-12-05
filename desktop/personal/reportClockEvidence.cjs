const fs = require('node:fs/promises');
const { identifyReportClock, reportInstant } = require('./reportClock.cjs');

async function gameClockAnchor(file, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  let handle;
  try {
    handle = await fs.open(file, 'r');
    const before = await handle.stat();
    const length = Math.min(before.size, 65536);
    if (!length || Date.now() - before.mtimeMs > 120000) return null;
    const bytes = Buffer.alloc(length);
    const { bytesRead } = await handle.read(bytes, 0, length, before.size - length);
    const after = await handle.stat();
    if (after.size !== before.size || after.mtimeMs !== before.mtimeMs) return null;
    const complete = bytes.subarray(0, bytesRead).lastIndexOf(10);
    if (complete < 0) return null;
    const stamps = Array.from(
      bytes
        .subarray(0, complete)
        .toString('utf8')
        .matchAll(/^\[(\d{4})\.(\d{2})\.(\d{2})-(\d{2})\.(\d{2})\.(\d{2}):(\d{3})\]/gm),
      (stamp) => {
        const [y, month, day, hh, mm, ss, ms] = stamp.slice(1).map(Number);
        return Date.UTC(y, month - 1, day, hh, mm, ss, ms);
      },
    );
    const wall = stamps.at(-1);
    const clock = identifyReportClock(wall, after.mtimeMs, zone);
    if (!clock) return null;
    const sameClock = (other) => other?.basis === clock.basis && other.zone === clock.zone;
    // A Rift exit need not be the last line flushed. Accept only the contiguous
    // tail whose own timestamps independently match the same recent write.
    let start = wall;
    for (let i = stamps.length - 2; i >= 0; i--) {
      const earlier = stamps[i];
      if (earlier > start || !sameClock(identifyReportClock(earlier, after.mtimeMs, zone))) break;
      start = earlier;
    }
    return { start, wall, written: Math.trunc(after.mtimeMs), clock };
  } catch {
    return null;
  } finally {
    await handle?.close().catch(() => {});
  }
}

function extendReportClock(session, anchor) {
  if (!anchor || session.end !== anchor.wall) return false;
  const windows = (session.reportClockWindows ||= []);
  const last = windows.at(-1);
  if (last && last.written >= anchor.written) return false;
  if (
    last &&
    anchor.written - last.written <= 120000 &&
    last.clock.basis === anchor.clock.basis &&
    last.clock.zone === anchor.clock.zone &&
    anchor.wall >= last.end
  ) {
    last.end = anchor.wall;
    last.written = anchor.written;
  } else {
    windows.push({
      start:
        Number.isSafeInteger(anchor.start) && Number.isSafeInteger(session.start)
          ? Math.min(anchor.wall, Math.max(anchor.start, session.start))
          : anchor.wall,
      end: anchor.wall,
      written: anchor.written,
      clock: anchor.clock,
    });
    // The session keeps its sparse evidence as long as it keeps the original visits.
  }
  return true;
}

function verifiedReportInstant(wall, session) {
  if (!Number.isSafeInteger(wall) || wall <= 0) return undefined;
  const possible = (session?.reportClockWindows || [])
    .filter((window) => window.start <= wall && wall <= window.end)
    .map((window) => reportInstant(wall, window.clock));
  return possible.length && possible.every((instant) => instant === possible[0])
    ? possible[0]
    : undefined;
}

function historyReportSession(session) {
  const { visits, clearReports, lootEvents } = session;
  // Preserve the original value and all join keys. Consumers can explicitly use the instant.
  function addReportTime(row) {
    const at = verifiedReportInstant(row.at, session);
    return at === undefined ? row : { ...row, reportAt: at };
  }
  return {
    visits: visits?.map(addReportTime),
    clearReports: clearReports?.map(addReportTime),
    lootEvents: lootEvents?.map(addReportTime),
  };
}

module.exports = {
  gameClockAnchor,
  extendReportClock,
  verifiedReportInstant,
  historyReportSession,
};
