const fields = new Set([
  'Effectiveness',
  'EffectivenessEarly',
  'EffectivenessLate',
  'ManaCost',
  'Cooldown',
]);
const revision = (row) =>
  row &&
  Number.isSafeInteger(row.build) &&
  row.build > 0 &&
  Number.isSafeInteger(row.hotfix) &&
  row.hotfix >= 0 &&
  typeof row.patch === 'string' &&
  /^\d{1,6}(?:\.\d{1,6}){0,3}$/.test(row.patch) &&
  typeof row.updated === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(row.updated) &&
  Number.isFinite(Date.parse(row.updated)) &&
  typeof row.hash === 'string' &&
  /^[a-f0-9]{16,64}$/.test(row.hash);

const destinationMatches = (entry, source) =>
  revision(source) && String(entry?.patch) === source.patch && entry?.hotfix === source.hotfix;

export function selectPatchSkillData(entry, data) {
  if (data?.status === 'baseline' && destinationMatches(entry, data.source))
    return { status: 'baseline', after: data.source, changes: [] };
  const diff = data?.comparison;
  if (
    data?.status !== 'compared' ||
    diff?.schema !== 1 ||
    diff?.source !== 'Broken Oath public API' ||
    !destinationMatches(entry, diff.after) ||
    !revision(diff.before) ||
    diff.before.updated >= diff.after.updated ||
    diff.before.hash === diff.after.hash ||
    diff.before.build > diff.after.build ||
    (diff.before.build === diff.after.build && diff.before.hotfix > diff.after.hotfix) ||
    !Array.isArray(diff.changes) ||
    diff.changes.length > 4096
  )
    return null;
  const { before, after } = diff;
  const scope =
    before.build === after.build &&
    before.patch === after.patch &&
    before.hotfix + 1 === after.hotfix
      ? 'adjacent-hotfix'
      : 'observed-range';
  if (scope !== diff.scope) return null;
  const ids = new Set();
  for (const row of diff.changes) {
    if (
      !row ||
      typeof row.id !== 'string' ||
      !/^[\w-]{1,128}$/.test(row.id) ||
      ids.has(row.id) ||
      typeof row.name !== 'string' ||
      !row.name ||
      row.name.length > 128 ||
      !['added', 'removed', 'changed'].includes(row.kind)
    )
      return null;
    ids.add(row.id);
    if (
      row.kind === 'changed' &&
      (!Array.isArray(row.changes) ||
        !row.changes.length ||
        row.changes.length > fields.size ||
        new Set(row.changes.map((change) => change?.field)).size !== row.changes.length ||
        row.changes.some(
          (change) =>
            !fields.has(change?.field) ||
            !Number.isFinite(change.before) ||
            !Number.isFinite(change.after) ||
            change.before === change.after,
        ))
    )
      return null;
  }
  return { status: 'compared', scope, before, after, changes: diff.changes };
}
