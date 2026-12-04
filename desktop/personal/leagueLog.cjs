const fs = require('node:fs/promises');
const { createHash } = require('node:crypto');
const { ingest } = require('./log.cjs');

const leagueBinding = /AtlasAcct\d+: .*? bound in league (\S+)/;

// A range starts at the game's binding line, not at a league-picker event.
async function scanBindings(file, prior, chunkSize = 1024 * 1024) {
  const fh = await fs.open(file, 'r');
  try {
    const { size } = await fh.stat();
    const prefix = Buffer.alloc(512);
    if ((await fh.read(prefix, 0, 512, 0)).bytesRead !== 512) return null;
    const id = createHash('sha256').update(prefix).digest('hex');
    const index =
      prior?.id === id && prior.size <= size
        ? prior
        : { id, size: 0, end: 0, offset: 0, line: '', ranges: [{ start: 0, league: null }] };
    const buffer = Buffer.alloc(Math.min(chunkSize, Math.max(0, size - index.offset)));
    if (buffer.length) {
      const { bytesRead } = await fh.read(buffer, 0, buffer.length, index.offset);
      let from = 0;
      while (from < bytesRead) {
        const newline = buffer.indexOf(10, from);
        const limit = newline < 0 || newline >= bytesRead ? bytesRead : newline;
        // A binding is a short log record. Ignore oversized lines rather than retaining them.
        if (index.line !== null) {
          index.line =
            index.line.length + limit - from <= 4096
              ? index.line + buffer.toString('latin1', from, limit)
              : null;
        }
        if (limit === bytesRead) break;
        const binding = leagueBinding.exec(index.line || '');
        if (binding && binding[1] !== index.ranges.at(-1).league)
          index.ranges.push({ start: index.end, league: binding[1] });
        index.line = '';
        index.end = index.offset + limit + 1;
        from = limit + 1;
      }
      index.offset += bytesRead;
    }
    index.size = size;
    return index;
  } finally {
    await fh.close();
  }
}

async function ingestLeagueLog(file, index, state, league) {
  if (!index) return { changed: false, current: null, pending: false };
  const selected = league.private ? league.id.slice(6) : league.id;
  const known = new Set([...(league.publicIds || []), ...(league.privateCodes || [])]);
  let changed = false;
  let current = null;
  for (const [i, range] of index.ranges.entries()) {
    const end = index.ranges[i + 1]?.start ?? index.end;
    if (end <= range.start) continue;
    const matches = known.has(range.league) && range.league === selected;
    if (!matches && known.has(range.league)) continue;
    const target = matches ? state : (state.unassigned ||= { sessions: {} });
    const { id } = index;
    changed =
      (await ingest(file, target, {
        index: range.start,
        bindingRange: true,
        from: { [id]: range.start },
        to: { [id]: end },
      })) || changed;
    if (matches && i === index.ranges.length - 1 && index.end === index.size)
      current = id + '-' + range.start;
  }
  return { changed, current, pending: index.offset < index.size };
}

module.exports = { scanBindings, ingestLeagueLog };
