// Curated comparisons from this Wiki's reviewed Patch Notes. Keep context attached to values.
export const patchComparisons = {
  'patch-102-hotfix-1': [
    ...['Power Shot', 'Split Shot'].map((term) => ({
      term,
      aspect: 'Low-level damage|Урон на низких уровнях|低等级伤害|저레벨 피해',
      before: '100%',
      after: '≤160%',
      kind: 'buff',
      note: 'Relative to prior damage; unchanged at gem level 20.|От прежнего урона; на 20-м уровне камня без изменений.|相对原伤害；宝石 20 级不变。|이전 피해 기준, 젬 20레벨에서는 변화 없음.',
    })),
    {
      term: 'Gate 10',
      aspect: 'Life|Здоровье|生命值|생명력',
      before: '100%',
      after: '50%',
      kind: 'change',
      note: 'Relative to its prior life|От прежнего здоровья|相对原生命值|이전 생명력 기준',
    },
    {
      term: 'Guardians · RL 5–9',
      aspect: 'Signature hit damage|Урон особых ударов|招牌攻击伤害|특수 공격 피해',
      before: '100%',
      after: '≈60%',
      kind: 'change',
      note: 'Relative to prior damage|От прежнего урона|相对原伤害|이전 피해 기준',
    },
  ],
  patch: [
    {
      term: 'Heart of the White Silence',
      aspect:
        'Winter Orb limit bonus|Бонус к лимиту Winter Orb|Winter Orb 上限加成|Winter Orb 한도 보너스',
      before: '+1',
      after: '+2',
      kind: 'buff',
    },
    {
      term: 'Orbit of the Forge',
      aspect:
        'More Orbit skill damage|Урон умений Orbit (more)|Orbit 技能额外伤害|Orbit 스킬 증폭 피해',
      before: '15%',
      after: '25%',
      kind: 'buff',
    },
    {
      term: 'Oath of the Red Harvest',
      aspect: 'More Bleeding damage|Урон кровотечения (more)|流血额外伤害|출혈 증폭 피해',
      before: '20%',
      after: '30%',
      kind: 'buff',
    },
    {
      term: "Wild Trog's Thunderchord",
      aspect:
        'Spark strike speed bonus|Бонус к скорости ударов Spark|Spark 攻击速度加成|Spark 공격 속도 보너스',
      before: '70–85%',
      after: '20–25%',
      kind: 'nerf',
    },
    {
      term: 'Halo of the Restless Saint',
      aspect: 'Orbit bonus|Бонус Orbit|Orbit 加成|Orbit 보너스',
      before: '+2',
      after: '+1',
      kind: 'nerf',
    },
    {
      term: 'Halo of the Restless Saint',
      aspect: 'Damage while standing still|Урон стоя на месте|静止时伤害|정지 중 피해',
      before: null,
      after: null,
      kind: 'disputed',
      note: 'Patch notes: 12–14%; catalog: 30–35%. Not verified in game.|Патчноут: 12–14%; каталог: 30–35%. В игре не проверено.|补丁说明 12–14%；图鉴 30–35%。未经游戏内验证。|패치 노트 12–14%, 도감 30–35%. 게임 내 미확인.',
    },
  ],
};

export const patchFileComparisons = {
  'patch-102-hotfix-1': {
    missingBaseline: true,
    from: 'Patch 102',
    to: 'Patch 102 · Hotfix 1',
    note: 'No separate pre-hotfix snapshot is available. The file comparison cannot isolate Hotfix 1; the guide notes above are separate.|Нет отдельного снимка до хотфикса. Сравнение файлов не позволяет выделить Хотфикс 1; выше приведены отдельные заметки из игры.|没有独立的修复前快照，无法从文件中单独确认热修复 1 的变化；上方是游戏指南内容。|핫픽스 전 스냅샷이 없어 핫픽스 1만 비교할 수 없습니다. 위의 게임 안내는 별개입니다.',
    rows: [],
  },
  patch: {
    from: 'Patch 101 Playtest',
    to: 'Patch 102',
    note: 'Compared installed game tables. The coefficients are not measured DPS, and the snapshots do not identify which Patch 102 update introduced each change.|Сравнение таблиц установленных версий игры. Это коэффициенты, а не измеренный DPS. По снимкам нельзя определить, в каком обновлении Patch 102 появилось изменение.|比较已安装游戏的表格。系数并非实测 DPS，快照无法区分变更来自补丁 102 的哪次更新。|설치된 게임의 표를 비교했습니다. 실측 DPS가 아니며, 패치 102의 어느 업데이트에서 바뀌었는지는 이 스냅샷으로 확인할 수 없습니다.',
    rows: [
      ['Leap Slam', '2.898', '3.6225'],
      ['Rain of Arrows', '2.2963', '3.2148'],
      ['Caustic Arrow', '3.1911', '4.4675'],
    ].map(([term, before, after]) => ({
      term,
      before,
      after,
      kind: 'files',
      aspect: 'Weapon damage multiplier|Множитель урона оружия|武器伤害倍率|무기 피해 배율',
    })),
  },
};

export function patchKind(heading) {
  switch (heading.split('|')[0]) {
    case 'Added':
      return 'added';
    case 'Buffs':
      return 'buff';
    case 'Nerfs':
      return 'nerf';
    case 'Fixes':
      return 'fix';
    case 'Not in the in-game notes · From game data':
      return 'files';
    default:
      return 'change';
  }
}

export function matchesPatchQuery(query, ...values) {
  const clean = (s) =>
    String(s ?? '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[–—]/g, '-');
  const exhibit = values.map(clean).join(' ');
  return clean(query)
    .trim()
    .split(/\s+/)
    .every((token) => exhibit.includes(token));
}
