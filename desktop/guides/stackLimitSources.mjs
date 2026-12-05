import { formatUniqueMod, uniqueItemTitle } from './formatUniqueMod.mjs';

const statIds = {
  bleed: 'BleedStacks',
  ignite: 'IgniteStacks',
  shock: 'ShockStacks',
  fortify: 'FortifyMax',
};

export function isStackLimitStat(mechanic, statId) {
  return typeof statId === 'string' && statIds[mechanic] === statId;
}

// Only the stack-cap sentence on this verified support affects the cap. Its
// chance modifier remains relevant to the ordinary Shock source table.
export function splitStackLimitGem(mechanic, gem) {
  if (mechanic !== 'shock' || gem.id !== 'living_storm') return { other: gem.desc };
  const limit =
    /^Shocks from this skill stack: \d+ more Shocks on an enemy \(\d+ in all\), added up in full\./.exec(
      gem.desc,
    )?.[0];
  return limit ? { limit, other: gem.desc.slice(limit.length).trim() } : { other: gem.desc };
}

export function buildStackLimitSources(
  mechanic,
  gear,
  index,
  passives,
  passiveId = () => undefined,
) {
  const stat = statIds[mechanic];
  if (!stat) return null;
  const rows = [];
  function add(id, group, cells) {
    rows.push({ id, group, cells });
  }
  for (const item of gear.uniques) {
    const limits = item.lines.filter(
      ({ key, lo, hi }) =>
        key?.[0] === stat &&
        key?.[1] === 'Flat' &&
        Number.isSafeInteger(lo) &&
        Number.isSafeInteger(hi) &&
        lo >= 0 &&
        hi > 0 &&
        hi >= lo,
    );
    if (limits.length)
      add('unique-' + item.id, 'uniqueItems', [
        uniqueItemTitle(item),
        'Unique item|Уникальный предмет|独特物品|고유 아이템',
        [...new Set(limits.map(formatUniqueMod))].join(' · '),
      ]);
  }
  for (const [name, region, mode, tags, value] of passives[stat] || []) {
    if (mode !== 'Flat' || !Number.isSafeInteger(value) || value <= 0) continue;
    add(passiveId(stat, [name, region, mode, tags, value]), 'passives', [
      name,
      'Passive node|Пассивный узел|天赋节点|패시브 노드',
      '+' + value + ' · ' + region + (tags.length ? ' · ' + tags.join(', ') : ''),
    ]);
  }
  for (const support of index.supports) {
    const { limit, other } = splitStackLimitGem(mechanic, support);
    if (!limit) continue;
    // The catalog's minion qualification also applies to the cap line.
    const qualification = /\bMinion skills: [^.]+\./.exec(other)?.[0];
    add(support.id, 'support', [
      support.name,
      'Support gem|Камень поддержки|辅助宝石|보조 젬',
      [limit, qualification].filter(Boolean).join(' '),
    ]);
  }
  if (!rows.length) return null;
  return {
    title: 'Maximum stack sources|Источники лимита стаков|最大层数来源|최대 중첩 출처',
    headers: [
      'Source|Источник|来源|출처',
      'Type|Тип|类型|유형',
      'Stack limit modifier|Изменение лимита стаков|层数上限词缀|중첩 한도 변경',
    ],
    group: 'stackLimits',
    rows: rows.map((row) => row.cells),
    targets: new Map(rows.map((row) => [row.cells, row.id])),
    targetGroups: new Map(rows.map((row) => [row.cells, row.group])),
  };
}
