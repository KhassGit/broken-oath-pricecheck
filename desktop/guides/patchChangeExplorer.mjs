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
