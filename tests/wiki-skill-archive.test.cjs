const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, readdir, readFile, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { skillSnapshot } = require('../scripts/wiki-skill-diff.cjs');
const { retainSkillRevision } = require('../scripts/wiki-skill-archive.cjs');

function revision(build, hotfix, hour, hash, effectiveness) {
  return skillSnapshot({
    schema: 2, game_build: build, patch: String(build), hotfix,
    game_data_updated_at: '2026-12-05T' + hour + ':00:00Z', data_hash: hash,
    files: ['skills.json'], build_pending: false,
  }, { skills: [{ Id: 'fixture', Name: 'Fixture', Effectiveness: effectiveness, _notes: 'NOT_PUBLIC_PROJECTION' }] });
}

test('retains the first baseline, a same-build hotfix and the next build without rewriting history', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'oath-skill-archive-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const base = revision(102, 0, '10', 'aaaaaaaaaaaaaaaa', 2);
  const hotfix = revision(102, 1, '11', 'bbbbbbbbbbbbbbbb', 3);
  const next = revision(103, 0, '12', 'cccccccccccccccc', 4);
  assert.deepEqual(await retainSkillRevision(directory, base), { status: 'baseline', comparison: null });
  const [file] = await readdir(directory);
  const original = await readFile(join(directory, file), 'utf8');
  assert.doesNotMatch(original, /NOT_PUBLIC_PROJECTION/);
  assert.deepEqual(await retainSkillRevision(directory, base), { status: 'unchanged', comparison: null });
  const hotfixDiff = await retainSkillRevision(directory, hotfix);
  assert.equal(hotfixDiff.status, 'compared');
  assert.equal(hotfixDiff.comparison.before.hotfix, 0);
  assert.equal(hotfixDiff.comparison.after.hotfix, 1);
  assert.deepEqual(hotfixDiff.comparison.changes[0].changes, [{ field: 'Effectiveness', before: 2, after: 3 }]);
  assert.equal((await retainSkillRevision(directory, next)).comparison.before.build, 102);
  await assert.rejects(retainSkillRevision(directory, base), /chronological/);
  await assert.rejects(retainSkillRevision(directory, revision(103, 0, '12', 'dddddddddddddddd', 5)), /chronological/);
  assert.equal((await readdir(directory)).length, 3);
  assert.equal(await readFile(join(directory, file), 'utf8'), original);
});

test('rejects a tampered last snapshot instead of treating it as the previous patch', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'oath-skill-archive-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await retainSkillRevision(directory, revision(102, 0, '10', 'aaaaaaaaaaaaaaaa', 2));
  const [file] = await readdir(directory);
  const target = join(directory, file);
  await writeFile(target, (await readFile(target, 'utf8')).replace('"Effectiveness":2', '"Effectiveness":9'));
  await assert.rejects(retainSkillRevision(directory, revision(102, 1, '11', 'bbbbbbbbbbbbbbbb', 3)), /digest mismatch/);
  assert.equal((await readdir(directory)).length, 1);
});
