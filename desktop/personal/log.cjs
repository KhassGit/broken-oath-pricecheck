const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');

function record(session, line) {
  const match =
    /^\[([\d.]+)-[\d.:]+\].*?LogBrokenOath: Display: Pouch\d+: ([a-z0-9_]+) (\d+) -> (\d+) \(([+-]\d+)\)/.exec(
      line,
    );
  if (!match) return;
  const delta = Number(match[5]);
  if (
    Number(match[4]) - Number(match[3]) !== delta ||
    !delta ||
    ['constructor', 'prototype', '__proto__'].includes(match[2])
  )
    return;
  const entry = (session.coins[match[2]] ||= { gain: 0, spent: 0 });
  if (delta > 0) entry.gain += delta;
  else entry.spent -= delta;
  session.date = match[1].replaceAll('.', '-');
}
async function ingest(file, state) {
  const fh = await fs.open(file, 'r');
  try {
    const { size } = await fh.stat();
    if (size < 512) return false;
    const prefix = Buffer.alloc(512);
    await fh.read(prefix, 0, 512, 0);
    const id = createHash('sha256').update(prefix).digest('hex');
    const session = (state.sessions[id] ||= { offset: 0, date: '', coins: {} });
    if (size <= session.offset) return false;
    const buffer = Buffer.alloc(Math.min(size - session.offset, 1024 * 1024));
    const { bytesRead } = await fh.read(buffer, 0, buffer.length, session.offset);
    const end = buffer.subarray(0, bytesRead).lastIndexOf(10) + 1;
    if (!end) return false;
    for (const line of buffer.toString('utf8', 0, end).split('\n')) record(session, line);
    session.offset += end;
    return true;
  } finally {
    await fh.close();
  }
}
module.exports = { record, ingest };
