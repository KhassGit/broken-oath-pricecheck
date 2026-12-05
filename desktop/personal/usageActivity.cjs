const dayMs = 86400000;
const moscowDay = (at) => Math.floor((at + 3 * 3600000) / dayMs);

function retainedActivityDays(previous, now) {
  const today = moscowDay(now);
  return Object.fromEntries(
    Object.entries(previous || {}).filter(([day, at]) => {
      const n = Number(day);
      return (
        String(n) === day &&
        Number.isInteger(n) &&
        n >= today - 6 &&
        n <= today &&
        Number.isSafeInteger(at) &&
        at > 0 &&
        at <= now &&
        moscowDay(at) === n
      );
    }),
  );
}

function observeActivity(previous, at, now = Date.now()) {
  if (
    !Number.isSafeInteger(at) ||
    at > now ||
    at <= 0 ||
    moscowDay(at) < moscowDay(now) - 6 ||
    previous?.[moscowDay(at)] !== undefined
  )
    return null;
  return { ...retainedActivityDays(previous, now), [moscowDay(at)]: at };
}

module.exports = { observeActivity, retainedActivityDays };
