const BEGIN = /LogBrokenOath: Display: SigTel\d+: Rift start slotted /;
const EXIT = /LogBrokenOath: Telemetry: zone_exit (\w+) reason (\w+)/;
const CLOCK = /LogBrokenOath: Telemetry: zone_exit clock .* wall_s (\d+)/;
function recordVisit(session, line, time) {
  const enter = /LogBrokenOath: Display: TelLevel\d+: zone_enter (\w+)/.exec(line);
  const zone = /LogBrokenOath: Display: Zone: SetZone '(.+)' \(rift\):/.exec(line);
  if (enter && enter[1] !== 'L_Zone_Rift') {
    delete session.visit;
    delete session.exit;
    return;
  }
  if (BEGIN.test(line) || enter || zone) {
    session.visit ??= { start: time(line), sigils: 0, core: 0, reveals: 0 };
    if (zone) session.visit.zone = zone[1];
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
  if (/LogBrokenOath: Display: WorldEvent: obelisk wave \d+\/\d+/.test(line))
    session.visit.obelisk = true;
  if (line.includes('Telemetry: map_clear queued {')) {
    const reds = /"loot_reds":(\d+)[,}]/.exec(line);
    if (reds) session.visit.redDrops = Number(reds[1]);
  }
  const sigil = /LogBrokenOath: Display: Sigil: \+(\d+) (Sigil .*?), pouch \d+/.exec(line);
  const core = /LogBrokenOath: Display: Core: \+(\d+) Core Sigil \(drop\)/.exec(line);
  if (sigil) {
    const count = Number(sigil[1]);
    session.visit.sigils += count;
    const name = sigil[2].split(' (')[0].trim();
    const counts = (session.visit.sigilNames ||= {});
    counts[name] = (counts[name] || 0) + count;
  }
  if (core) session.visit.core += Number(core[1]);
  const reveal = /LogBrokenOath: Display: Reveal\d+: picked up (\w+) Roll \d+%/.exec(line);
  if (reveal) {
    session.visit.reveals++;
    const items = (session.visit.items ||= {});
    if (!Object.hasOwn(Object.prototype, reveal[1])) items[reveal[1]] = (items[reveal[1]] || 0) + 1;
  }
}
module.exports = { recordVisit };
