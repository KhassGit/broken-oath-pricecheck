const { skillRevision, skillSnapshot, compareSkillSnapshots } = require('./wiki-skill-diff.cjs');
const api = 'https://api.playbrokenoath.com/v1/';
const timestamp = (i) => JSON.stringify([i.game_build, i.patch, i.hotfix, i.game_data_updated_at, i.data_hash]);

async function get(path, fetcher, signal, limit) {
  const response = await fetcher(api + path, { signal, redirect: 'error', credentials: 'omit' });
  if (!response.ok || !response.body) throw Error('Public API could not return ' + path);
  const items = [];
  let size = 0;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw Error('Public skill table exceeds size limit');
      items.push(Buffer.from(value));
    }
  } finally { await reader.cancel().catch(() => {}); }
  return JSON.parse(Buffer.concat(items).toString('utf8'));
}

async function captureSkillSnapshot(build, fetcher = fetch, previous = null) {
  if (build !== 'current' && (!Number.isSafeInteger(build) || build < 1))
    throw Error('Specify a verified build number or current');
  const root = build === 'current' ? 'game-data/' : `static/b${build}/`;
  const signal = AbortSignal.timeout(15000);
  const index = () => get(root + 'index.json', fetcher, signal, 128 * 1024);
  const before = await index();
  if (build !== 'current' && before.game_build !== build) throw Error('Wrong source build');
  const source = skillRevision(before);
  if (previous && Object.keys(source).every((key) => source[key] === previous[key])) return null;
  const skills = await get(root + 'skills.json', fetcher, signal, 4 * 1024 * 1024);
  const after = await index();
  if (timestamp(before) !== timestamp(after)) throw Error('Public skill revision changed during capture');
  return skillSnapshot(before, skills);
}

if (require.main === module) (async () => {
  const [, , a, b = 'current'] = process.argv;
  const build = (arg) => arg === 'current' ? arg : /^\d+$/.test(arg || '') ? Number(arg) : NaN;
  if (!a || process.argv.length > 4)
    throw Error('Usage: node scripts/compare-public-skills.cjs <previous build> [current|next build]');
  const [before, after] = await Promise.all([captureSkillSnapshot(build(a)), captureSkillSnapshot(build(b))]);
  console.log(JSON.stringify(compareSkillSnapshots(before, after), null, 2));
})().catch((error) => { console.error(error.message); process.exitCode = 1; });

module.exports = { captureSkillSnapshot };
