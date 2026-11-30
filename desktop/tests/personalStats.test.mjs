import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, appendFile, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import log from '../personal/log.cjs';

test('rotated and partially written game logs count wallet changes once across restarts', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'oath-ledger-'));
  try {
    const f = path.join(dir, 'BrokenOath.log'),
      state = { sessions: {} };
    const event =
      '[2026.12.01-01.02.03:123][ 1]LogBrokenOath: Display: Pouch79: gold 10 -> 17 (+7)';
    await writeFile(f, 'x'.repeat(512) + '\n' + event);
    await log.ingest(f, state);
    await appendFile(f, '\n');
    await log.ingest(f, state);
    const restart = JSON.parse(JSON.stringify(state)),
      backup = f + '.bak';
    await rename(f, backup);
    await log.ingest(backup, restart);
    assert.deepEqual(Object.values(restart.sessions)[0].coins.gold, { gain: 7, spent: 0 });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
