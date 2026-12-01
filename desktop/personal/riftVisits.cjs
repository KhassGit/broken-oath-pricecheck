const BEGIN = /LogBrokenOath: Display: SigTel\d+: Rift start slotted /;
const EXIT = /LogBrokenOath: Telemetry: zone_exit (\w+) reason (\w+)/;
const CLOCK = /LogBrokenOath: Telemetry: zone_exit clock .* wall_s (\d+)/;
function recordVisit(session, line, time) {
  if (BEGIN.test(line)) {
    session.visit = { start: time(line), sigils: 0, core: 0, reveals: 0 };
    delete session.exit;
    return;
  }
  if (line.includes('Telemetry: zone_exit ')) {
    const exit = EXIT.exec(line);
    if (exit) {
      session.exit = exit[1] === 'Rift' ? { at: time(line), reason: exit[2] } : null;
      if (!session.exit) delete session.visit;
      return;
    }
    const clock = session.exit && CLOCK.exec(line);
    if (clock) {
      const { at, reason } = session.exit;
      const seconds = Number(clock[1]);
      if (
        at !== null &&
        time(line) >= at &&
        time(line) - at < 1000 &&
        Number.isSafeInteger(seconds)
      ) {
        const visits = (session.visits ||= []);
        if (visits.at(-1)?.at !== at) {
          visits.push({ at, reason, seconds, pickups: session.visit || null });
        }
      }
      delete session.exit;
      delete session.visit;
    }
    return;
  }
  if (!session.visit || session.exit) return;
  const sigil = /LogBrokenOath: Display: Sigil: \+(\d+) Sigil .*?, pouch \d+/.exec(line);
  const core = /LogBrokenOath: Display: Core: \+(\d+) Core Sigil \(drop\)/.exec(line);
  if (sigil) session.visit.sigils += Number(sigil[1]);
  if (core) session.visit.core += Number(core[1]);
  if (/LogBrokenOath: Display: Reveal\d+: picked up \w+ Roll \d+%/.test(line))
    session.visit.reveals++;
}
module.exports = { recordVisit };
