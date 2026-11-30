export const labels = {
  magicIdol: 'Magic idol|Магический идол|魔法神像|마법 우상',
  oneLine: 'One-line magic idol|Магический идол с одним модом|单词缀魔法神像|옵션 한 줄 마법 우상',
  rareIdol:
    'Rare idol with an open affix|Редкий идол со свободным модом|有空词缀的稀有神像|빈 옵션이 있는 희귀 우상',
  donorIdol:
    'Compatible same-size donor|Совместимый донор того же размера|同尺寸兼容供体|같은 크기의 호환 재료 우상',
  white: 'Empty normal base|Белая база без вставок|无镶嵌普通基底|장착물 없는 일반 베이스',
  rare: 'Rare equipment|Редкая экипировка|稀有装备|희귀 장비',
  socketBase: 'Rare helmet without sockets|Редкий шлем без гнёзд|无孔稀有头盔|소켓 없는 희귀 투구',
  unique: 'Unique helmet|Уникальный шлем|暗金头盔|고유 투구',
  donor:
    'Rare helmet with an eligible mod|Редкий шлем с подходящим модом|有可用词缀的稀有头盔|이전 가능한 옵션이 있는 희귀 투구',
  marked:
    'Compatible Core Touched base|Совместимая база Core Touched|兼容的 Core Touched 基底|호환되는 Core Touched 베이스',
  rough: 'Rough jewel|Самоцвет Rough|Rough 珠宝|Rough 주얼',
  cut: 'Cut jewel|Самоцвет Cut|Cut 珠宝|Cut 주얼',
  faceted: 'Faceted jewel|Самоцвет Faceted|Faceted 珠宝|Faceted 주얼',
  radiant: 'Radiant jewel|Самоцвет Radiant|Radiant 珠宝|Radiant 주얼',
  embers: 'Core Ember (Forge)|Core Ember (кузница)|Core Ember（锻炉）|Core Ember (대장간)',
};
for (const tier of ['I', 'II', 'III', 'IV', 'V'])
  labels['r' + tier] = 'Rune ' + tier + '|Руна ' + tier + '|符文 ' + tier + '|룬 ' + tier;
const jewels = ['rough', 'cut', 'faceted', 'radiant'],
  fine = jewels.slice(1),
  runes = ['rI', 'rII', 'rIII', 'rIV', 'rV'];
const slot = (choices, count = 1, same = false) => ({
  choices: Array.isArray(choices) ? choices : [choices],
  count,
  same,
});
export const practices = {
  Restring: [slot('magicIdol'), slot(jewels)],
  'Family Infusing': [slot('oneLine'), slot('rough', 2)],
  Awakening: [slot('magicIdol'), slot(fine, 2)],
  'Idol Tempering': [slot(['magicIdol', 'rareIdol']), slot(['rIII', 'rIV'])],
  'Idol Binding': [slot(['magicIdol', 'rareIdol']), slot('donorIdol')],
  'Idol Filling': [slot('rareIdol'), slot(['rIII', 'rIV']), slot(fine, 2), slot('embers', 4)],
  'Family Imbuing': [slot('white'), slot(jewels)],
  'Family Reforge': [slot('rare'), slot(jewels, 3)],
  'Socket Boring': [slot('socketBase'), slot(runes), slot(jewels)],
  'Vowbinding: a Vow': [slot('unique'), slot('donor'), slot('rV')],
  'Vowbinding: the Mark': [slot('unique'), slot('marked'), slot('rV')],
  'Red Reawakening': [slot('unique'), slot(fine, 2)],
  'Jewel Polishing': [slot(jewels.slice(0, 3), 3, true)],
  'Rune Pressing': [slot(runes.slice(0, 3), 3, true)],
};
export function evaluatePractice(recipe, items) {
  const slots = practices[recipe];
  let start = 0;
  for (const { choices, count, same } of slots) {
    const selected = items.slice(start, start + count);
    if (selected.some((id) => !choices.includes(id)) || (same && new Set(selected).size > 1))
      return 'incompatible';
    if (selected.length < count) return 'incomplete';
    start += count;
  }
  return items.length === start ? 'ready' : 'incompatible';
}
export function practiceOutput(recipe, items) {
  if (evaluatePractice(recipe, items) !== 'ready') return '';
  if (recipe === 'Jewel Polishing') return jewels[jewels.indexOf(items[0]) + 1];
  if (recipe === 'Rune Pressing') return jewels[runes.indexOf(items[0]) + 1];
  return '';
}
