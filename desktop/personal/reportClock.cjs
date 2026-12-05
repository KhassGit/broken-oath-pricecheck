const HOUR = 3600000;
const clockFormats = new Map();

function localFields(instant, zone) {
  let formatter = clockFormats.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      fractionalSecondDigits: 3,
    });
    clockFormats.set(zone, formatter);
  }
  const fields = Object.fromEntries(
    formatter.formatToParts(instant).map(({ type, value }) => [type, Number(value)]),
  );
  return Date.UTC(
    fields.year,
    fields.month - 1,
    fields.day,
    fields.hour,
    fields.minute,
    fields.second,
    fields.fractionalSecond,
  );
}

// A DST fold can map one wall-clock value to two instants. A gap maps to neither.
function localInstants(wall, zone) {
  if (!Number.isSafeInteger(wall) || wall <= 0 || !Number.isFinite(new Date(wall).getTime()))
    return [];
  try {
    const offsets = new Set(
      [-36, 0, 36].map((hours) => {
        const sample = wall + hours * HOUR;
        return localFields(sample, zone) - sample;
      }),
    );
    return [...offsets]
      .map((offset) => wall - offset)
      .filter((instant) => localFields(instant, zone) === wall)
      .sort((a, b) => a - b);
  } catch {
    return [];
  }
}

// Compare against a recent write of the same log, not the time of upload.
function identifyReportClock(wall, writeAt, zone, now = Date.now()) {
  if (!Number.isSafeInteger(wall) || wall <= 0 || !Number.isFinite(writeAt)) return null;
  if (now - writeAt > 120000 || writeAt > now + 1000) return null;
  const near = (instant) => Math.abs(instant - writeAt) <= 1500;
  const candidates = localInstants(wall, zone);
  const local = candidates.some(near);
  const utc = near(wall);
  if (local && utc) return { basis: 'coincident', zone };
  if (local) return { basis: 'local', zone };
  return utc ? { basis: 'utc' } : null;
}

function reportInstant(wall, clock) {
  if (!clock || !Number.isSafeInteger(wall) || wall <= 0) return undefined;
  if (clock.basis === 'utc') return wall;
  const candidates = localInstants(wall, clock.zone);
  if (candidates.length !== 1) return undefined;
  if (clock.basis === 'coincident' && candidates[0] !== wall) return undefined;
  if (clock.basis !== 'local' && clock.basis !== 'coincident') return undefined;
  return candidates[0];
}

module.exports = { identifyReportClock, localInstants, reportInstant };
