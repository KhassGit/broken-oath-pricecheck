export const PATCH_FEED_MAX_BYTES = 512 * 1024;
const fields = (obj, required, optional = []) => {
  if (
    !obj ||
    typeof obj !== 'object' ||
    Array.isArray(obj) ||
    !required.every((key) => Object.hasOwn(obj, key)) ||
    !Object.keys(obj).every((key) => required.includes(key) || optional.includes(key))
  )
    throw new TypeError('Invalid patch feed fields');
};
const plain = (value, max) => {
  if (
    typeof value !== 'string' ||
    value.length > max ||
    !value.trim() ||
    /[\p{Cc}\p{Cf}]|<\s*(?:\/?[a-z!][a-z0-9:-]*\b|[!?])[^>]*>|\b(?:[a-z][a-z\d+.-]*:\/\/|(?:javascript|data|file|oath-art):)/iu.test(
      value,
    )
  )
    throw new TypeError('Patch feed requires plain text, not markup or URLs');
  return value.trim();
};
const count = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const array = (value, min, max) => {
  if (!Array.isArray(value) || !count(value.length, min, max))
    throw new TypeError('Invalid patch feed collection size');
  return Array.from(value);
};
const kinds = ['added', 'buff', 'nerf', 'fix', 'change', 'disputed'];

function comparisons(value) {
  const keys = new Set();
  return array(value, 0, 64).map((row) => {
    fields(row, ['term', 'aspect', 'before', 'after', 'kind'], ['note']);
    if (!kinds.includes(row.kind) || (row.before === null) !== (row.after === null))
      throw new TypeError('Invalid patch comparison');
    const term = plain(row.term, 120),
      aspect = plain(row.aspect, 240);
    const key = JSON.stringify([term, aspect]);
    if (keys.has(key)) throw new TypeError('Duplicate patch comparison');
    keys.add(key);
    return {
      term,
      aspect,
      before: row.before === null ? null : plain(row.before, 100),
      after: row.after === null ? null : plain(row.after, 100),
      kind: row.kind,
      ...(Object.hasOwn(row, 'note') ? { note: plain(row.note, 1000) } : {}),
    };
  });
}
function fileComparison(value) {
  fields(value, ['from', 'to', 'note', 'rows'], ['missingBaseline']);
  const from = plain(value.from, 120),
    to = plain(value.to, 120);
  const rows = comparisons(value.rows);
  if (
    from === to ||
    (Object.hasOwn(value, 'missingBaseline') && typeof value.missingBaseline !== 'boolean') ||
    (value.missingBaseline === true ? rows.length !== 0 : rows.length === 0)
  )
    throw new TypeError('Invalid patch file comparison provenance');
  return {
    from,
    to,
    note: plain(value.note, 1000),
    rows,
    ...(value.missingBaseline ? { missingBaseline: true } : {}),
  };
}
function entry(value) {
  fields(
    value,
    ['id', 'patch', 'hotfix', 'title', 'summary', 'sections', 'provenance'],
    ['comparisons', 'fileComparison'],
  );
  if (
    !count(value.patch, 1, 1000000) ||
    !count(value.hotfix, 0, 10000) ||
    value.id !== 'patch-' + value.patch + (value.hotfix ? '-hotfix-' + value.hotfix : '')
  )
    throw new TypeError('Invalid canonical patch identity');
  fields(value.provenance, ['source', 'build']);
  if (value.provenance.source !== 'in-game-guide') throw new TypeError('Unsupported patch source');
  const headings = new Set();
  const sections = array(value.sections, 1, 16).map((raw) => {
    const [rawHeading, rawLines] = array(raw, 2, 2);
    const heading = plain(rawHeading, 200);
    if (headings.has(heading)) throw new TypeError('Duplicate patch section');
    headings.add(heading);
    const lines = array(rawLines, 1, 32).map((line) => plain(line, 2400));
    if (new Set(lines).size !== lines.length) throw new TypeError('Duplicate patch line');
    return [heading, lines];
  });
  return {
    id: value.id,
    patch: value.patch,
    hotfix: value.hotfix,
    title: plain(value.title, 250),
    summary: plain(value.summary, 1200),
    sections,
    provenance: { source: value.provenance.source, build: plain(value.provenance.build, 120) },
    ...(Object.hasOwn(value, 'comparisons') ? { comparisons: comparisons(value.comparisons) } : {}),
    ...(Object.hasOwn(value, 'fileComparison')
      ? { fileComparison: fileComparison(value.fileComparison) }
      : {}),
  };
}

// Pure and shared by publisher and client. A malformed snapshot is rejected in its entirety.
export function parsePatchFeed(input) {
  try {
    const raw = typeof input === 'string' ? input : JSON.stringify(input);
    if (
      typeof raw !== 'string' ||
      raw.length > PATCH_FEED_MAX_BYTES ||
      new TextEncoder().encode(raw).byteLength > PATCH_FEED_MAX_BYTES
    )
      throw new TypeError('Patch feed exceeds byte limit');
    const value = JSON.parse(raw);
    fields(value, ['schemaVersion', 'revision', 'generatedAt', 'patches']);
    if (
      value.schemaVersion !== 1 ||
      !count(value.revision, 1, Number.MAX_SAFE_INTEGER) ||
      typeof value.generatedAt !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value.generatedAt)
    )
      throw new TypeError('Invalid patch feed metadata');
    const generatedAt = new Date(value.generatedAt).toISOString();
    if (
      generatedAt !== value.generatedAt &&
      generatedAt.replace('.000Z', 'Z') !== value.generatedAt
    )
      throw new TypeError('Invalid patch feed UTC timestamp');
    const patches = array(value.patches, 0, 40).map(entry);
    if (new Set(patches.map(({ id }) => id)).size !== patches.length)
      throw new TypeError('Duplicate patch feed entry');
    return { schemaVersion: 1, revision: value.revision, generatedAt, patches };
  } catch (error) {
    if (error instanceof TypeError) throw error;
    throw new TypeError('Invalid patch feed', { cause: error });
  }
}
