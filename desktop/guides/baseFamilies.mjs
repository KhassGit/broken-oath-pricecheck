const families = {
  Spear: 'Spears|Копья|长矛|창',
  Sword: 'Swords|Мечи|剑|검',
  Bow: 'Bows|Луки|弓|활',
  Axe: 'Axes|Топоры|斧|도끼',
  Mace: 'Maces|Булавы|锤|철퇴',
  Scythe: 'Scythes|Косы|镰刀|낫',
  Staff: 'Staves|Посохи|长杖|지팡이',
  Dagger: 'Daggers|Кинжалы|匕首|단검',
  Claw: 'Claws|Когти|爪|클로',
  Fist: 'Fist weapons|Кистевое оружие|拳套|권갑',
  Wand: 'Wands|Жезлы|法杖|마법봉',
};
const offHandFamilies = {
  Shield: 'Shields|Щиты|盾牌|방패',
  Quiver: 'Quivers|Колчаны|箭袋|화살통',
  Tome: 'Tomes|Фолианты|法典|마도서',
};
const idolFamilies = {
  Idol1: '1 cell|1 ячейка|1 格|1칸',
  Idol2: '2 cells|2 ячейки|2 格|2칸',
  Idol3: '3 cells|3 ячейки|3 格|3칸',
  Idol4: '4 cells|4 ячейки|4 格|4칸',
};
const defences = [
  ['Armour', 'Armour', 'Броня', '护甲', '방어도'],
  ['Evasion', 'Evasion', 'Уклонение', '闪避', '회피'],
  ['EnergyShield', 'Energy shield', 'Энергощит', '能量护盾', '에너지 보호막'],
];
export function baseFamilyOf(entry) {
  if (entry.category !== 'bases') return '';
  if (entry.group === 'Idol') return idolFamilies[`Idol${entry.cells}`] || '';
  if (entry.group === 'OffHand') return offHandFamilies[entry.kind] || entry.kind;
  if (entry.group === 'MainHand') {
    const key = Object.keys(families).find((tag) => entry.tags.includes(tag));
    return families[key] || entry.kind;
  }
  if (!['Chest', 'Helm', 'Boots', 'Gloves'].includes(entry.group)) return '';
  const tags = defences.filter(([tag]) => entry.tags.includes(tag));
  return tags.length
    ? [1, 2, 3, 4].map((i) => tags.map((row) => row[i]).join(' / ')).join('|')
    : '';
}
export function gripOf(entry) {
  if (entry.tags.includes('TwoHand')) return 'Two-handed|Двуручное|双手|양손';
  if (entry.tags.includes('OneHand')) return 'One-handed|Одноручное|单手|한손';
  if (entry.tags.includes('DualBlades') || entry.tags.includes('MaceShield'))
    return 'Paired|Парное|成对武器|한 쌍 무기';
  return 'Other|Прочее|其他|기타';
}
