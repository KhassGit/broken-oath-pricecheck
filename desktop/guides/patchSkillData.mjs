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

// A captured revision does not imply that official prose exists for it.
const patchKey = (entry) => [entry?.patch, entry?.hotfix].join('/');

export function patchSkillViews(editorial, feed) {
  const versions = Array.isArray(feed) ? feed.slice(0, 64) : feed ? [feed] : [];
  const byVersion = new Map();
  for (const data of versions) {
    const source = data?.status === 'baseline' ? data.source : data?.comparison?.after;
    if (!revision(source)) continue;
    const view = selectPatchSkillData(source, data);
    if (!view) continue;
    const key = patchKey(source);
    if (byVersion.get(key)?.after.updated >= view.after.updated) continue;
    byVersion.set(key, view);
  }
  const entries = [...editorial];
  const known = new Set(editorial.map(patchKey));
  for (const [key, view] of byVersion) {
    if (known.has(key)) continue;
    const { patch, hotfix, build } = view.after;
    const title = ['Patch', 'Патч', '补丁', '패치']
      .map(
        (prefix, lang) =>
          prefix +
          ' ' +
          patch +
          (hotfix ? ' · ' + ['Hotfix', 'Хотфикс', '热修复', '핫픽스'][lang] + ' ' + hotfix : ''),
      )
      .join('|');
    const summary =
      'From public API data. No official notes in the Wiki yet.|По данным публичного API. Официальных заметок пока нет в Wiki.|来自公开 API 数据，Wiki 暂无官方说明。|공개 API 데이터 기반이며 Wiki에 공식 노트가 아직 없습니다.';
    entries.push({
      id: 'api-patch-' + patch + '-hf' + hotfix,
      category: 'patchNotes',
      group: 'gameUpdates',
      patch,
      hotfix,
      build,
      apiOnly: true,
      title,
      summary,
      sections: [],
      keys: view.changes.map((item) => item.name).join(' '),
      imageSrc: './currency/oathshard.png',
    });
  }
  return { entries, dataFor: (entry) => byVersion.get(patchKey(entry)) ?? null };
}
