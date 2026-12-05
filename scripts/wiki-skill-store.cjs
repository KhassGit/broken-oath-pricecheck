const { encode, decode, archiveName } = require('./wiki-skill-archive.cjs');
const { compareSkillSnapshots } = require('./wiki-skill-diff.cjs');

const headKey = 'skills/head.json';
const namePattern = /^\d{17}-[a-f0-9]{64}\.json$/;
const revisionKey = (name) => 'skills/revisions/' + name.slice(0, 17) + '.json';

function parseHead(value) {
  if (!value) return null;
  const { body, etag } = value;
  if (!etag || typeof body !== 'string' || Buffer.byteLength(body) > 1024) throw Error('Invalid skill archive head');
  const { schema, latest, previous } = JSON.parse(body);
  if (schema !== 1 || typeof latest !== 'string' || !namePattern.test(latest) ||
      (previous !== null && (typeof previous !== 'string' || !namePattern.test(previous) ||
       previous.slice(0, 17) >= latest.slice(0, 17))))
    throw Error('Invalid skill archive head');
  return { latest, previous, etag };
}

async function readRevision(store, name) {
  const item = await store.get(revisionKey(name), 2 * 1024 * 1024);
  if (!item) throw Error('Skill revision is missing');
  const snapshot = decode(item.body);
  if (archiveName(snapshot, item.body) !== name) throw Error('Skill revision digest mismatch');
  return snapshot;
}

async function readStoredSkillComparison(store) {
  const head = parseHead(await store.get(headKey, 1024));
  if (!head) return { status: 'unavailable', comparison: null };
  const after = await readRevision(store, head.latest);
  if (!head.previous) return { status: 'baseline', source: after.source, comparison: null };
  const before = await readRevision(store, head.previous);
  return { status: 'compared', source: after.source, comparison: compareSkillSnapshots(before, after) };
}

// Store contract: get returns null or {body, etag}; put returns false only
// when the atomic condition fails. Storage/network failures must throw.
async function retainStoredSkillRevision(store, received) {
  const body = encode(received);
  const snapshot = decode(body);
  const name = archiveName(snapshot, body);
  const key = revisionKey(name);
  for (let attempt = 0; attempt < 4; attempt++) {
    const head = parseHead(await store.get(headKey, 1024));
    const previous = head ? await readRevision(store, head.latest) : null;
    if (head?.latest === name) return { status: 'unchanged' };
    if (previous) compareSkillSnapshots(previous, snapshot);

    if (!(await store.put(key, body, { ifNoneMatch: '*' }))) {
      const existing = await store.get(key, 2 * 1024 * 1024);
      if (existing?.body !== body) throw Error('Conflicting payload for the same skill revision');
    }
    const pointer = JSON.stringify({ schema: 1, latest: name, previous: head?.latest ?? null });
    const condition = head ? { ifMatch: head.etag } : { ifNoneMatch: '*' };
    if (await store.put(headKey, pointer, condition)) return { status: head ? 'advanced' : 'baseline' };
  }
  throw Error('Skill archive head changed repeatedly; retry later');
}

async function pollStoredSkillRevision(store, fetcher = fetch) {
  const head = parseHead(await store.get(headKey, 1024));
  const previous = head ? await readRevision(store, head.latest) : null;
  const { captureSkillSnapshot } = require('./compare-public-skills.cjs');
  const received = await captureSkillSnapshot('current', fetcher, previous?.source);
  if (received) await retainStoredSkillRevision(store, received);
  return readStoredSkillComparison(store);
}

module.exports = { readStoredSkillComparison, retainStoredSkillRevision, pollStoredSkillRevision };
