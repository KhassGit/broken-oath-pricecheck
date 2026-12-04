import gear from './cubeItems.json';
import passives from './itemTypePassives.json';
import { uniqueItemTitle } from './formatUniqueMod.mjs';
import { itemIcon } from '../marketArt';

const names = {
  Wand: 'Wands|Жезлы|法杖|마법봉',
  Idol: 'Idols|Идолы|神像|우상',
  Bow: 'Bows|Луки|弓|활',
  DualBlades: 'Dual blades|Парные клинки|双刃|쌍검',
  Greatsword: 'Greatswords|Двуручные мечи|巨剑|대검',
  MaceShield: 'Mace and shield|Булава и щит|锤盾|철퇴와방패',
  Scythe: 'Scythes|Косы|镰刀|낫',
  Staff: 'Staves|Посохи|长杖|지팡이',
  Chest: 'Body armour|Нагрудники|胸甲|갑옷',
  Helm: 'Helms|Шлемы|头盔|투구',
  Gloves: 'Gloves|Перчатки|手套|장갑',
  Boots: 'Boots|Сапоги|靴子|장화',
  Ring: 'Rings|Кольца|戒指|반지',
  Amulet: 'Amulets|Амулеты|护身符|목걸이',
  Belt: 'Belts|Пояса|腰带|허리띠',
  Quiver: 'Quivers|Колчаны|箭袋|화살통',
  OneHandSword: 'One-handed swords|Одноручные мечи|单手剑|한손검',
  OneHandAxe: 'One-handed axes|Одноручные топоры|单手斧|한손도끼',
  OneHandMace: 'One-handed maces|Одноручные булавы|单手锤|한손철퇴',
  Dagger: 'Daggers|Кинжалы|匕首|단검',
  Claw: 'Claws|Когти|爪|발톱',
  Fist: 'Fist weapons|Кистевое оружие|拳套|권갑',
  Shield: 'Shields|Щиты|盾牌|방패',
  Tome: 'Tomes|Фолианты|法典|마도서',
  DwarvenRune: 'Dwarven runes|Дворфийские руны|矮人符文|드워프룬',
};

export const itemTypes = [...new Set(gear.bases.map((b) => b.kind))].map((kind) => {
  const bases = gear.bases.filter((b) => b.kind === kind);
  const byId = new Map(bases.map((b) => [b.id, b]));
  const uniques = gear.uniques.filter((u) => byId.has(u.base));
  const title = names[kind] || kind;
  const nodes = (passives[kind] || []).map(({ name, region, effect }) => [name, region, effect]);
  const baseRows = bases.map((b) => [b.name, String(b.level), b.implicit.join(' · ') || '—']);
  const uniqueRows = uniques.map((u) => [uniqueItemTitle(u), byId.get(u.base).name]);
  const summary =
    kind === 'Idol'
      ? 'Place idols in the idol grid to gain their bonuses.|Размещайте идолы в сетке идолов, чтобы получить их бонусы.|将神像放入神像格以获得加成。|우상 격자에 우상을 배치하면 보너스를 받습니다.'
      : [
          `${bases.length} bases · ${uniques.length} uniques`,
          `Баз: ${bases.length} · Уников: ${uniques.length}`,
          `${bases.length} 种基底 · ${uniques.length} 件暗金`,
          `베이스 ${bases.length}종 · 고유 아이템 ${uniques.length}종`,
        ].join('|');
  return {
    id: 'item-type-' + kind,
    category: 'itemTypes',
    group: 'gearTypes',
    title,
    recipe: title.split('|')[0],
    aliases: [
      kind,
      kind.replace(/([a-z])([A-Z])/g, '$1 $2'),
      ...(kind === 'Wand' ? ['жезл'] : kind === 'Idol' ? ['идол'] : []),
    ],
    imageSrc: itemIcon(bases[0].id),
    headings: ['Item type|Тип предмета|物品类型|아이템 유형'],
    paragraphs: [summary],
    related:
      kind === 'Idol' ? ['codex-c30_hints_first_idol_Steps_1_Sub', 'codex-c30_faq_idols'] : [],
    damageTables: [
      {
        group: 'bases',
        title: 'Item bases|Базы предметов|物品基底|아이템 베이스',
        headers: [
          'Base|База|基底|베이스',
          'Level|Уровень|等级|레벨',
          'Base bonus|Бонус базы|基底加成|베이스 보너스',
        ],
        numeric: [1],
        rows: baseRows,
        targets: new Map(baseRows.map((row, i) => [row, bases[i].id])),
      },
      {
        group: 'uniqueItems',
        title: 'Unique items|Уникальные предметы|暗金物品|고유 아이템',
        headers: ['Unique|Уник|暗金|고유', 'Base|База|基底|베이스'],
        rows: uniqueRows,
        targets: new Map(uniqueRows.map((row, i) => [row, 'unique-' + uniques[i].id])),
      },
      {
        group: 'passives',
        title: 'Related passives|Связанные пассивки|相关天赋|관련 패시브',
        headers: [
          'Passive|Пассивка|天赋|패시브',
          'Region|Ветка|区域|영역',
          'Effect|Эффект|效果|효과',
        ],
        numeric: [],
        rows: nodes,
        targets: new Map(),
      },
    ],
  };
});
