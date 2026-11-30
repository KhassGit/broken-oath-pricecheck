export const categories = {
  cube: 'Cube|Куб|魔方|큐브',
  currency: 'Currencies|Валюты|货币|화폐',
  forge: 'Forge|Кузница|熔炉|대장간',
  uniques: 'Uniques & Vows|Уники и Vow|暗金与誓约|고유 장비와 서약',
  materials: 'Runes & jewels|Руны и самоцветы|符文与珠宝|룬과 주얼',
  idols: 'Idols|Идолы|神像|우상',
  gear: 'Equipment|Экипировка|装备|장비',
};
export const groups = {
  uses: 'Uses|Применение|用途|용도',
  operations: 'Crafts|Крафты|制作|제작',
  upgrade: 'Refine materials|Улучшение материалов|精炼材料|재료 정제',
  reroll: 'Reroll mods|Перекрутка модов|重掷词缀|옵션 재설정',
  target: 'Target crafting|Направленный крафт|定向制作|지정 제작',
  rarity: 'Change rarity|Повышение редкости|改变稀有度|희귀도 변경',
};
export function translate(text, lang) {
  const parts = text.split('|');
  return parts[{ en: 0, ru: 1, zh: 2, ko: 3 }[lang]] || parts[0];
}
export function findGuides(guides, category, group, query) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return guides.filter((g) => {
    if ((category && g.category !== category) || (group && g.group !== group)) return false;
    const text = [
      categories[g.category],
      groups[g.group],
      g.recipe,
      g.title,
      g.ingredients,
      g.outcome,
      g.keys,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}
