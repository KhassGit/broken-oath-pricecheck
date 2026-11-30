export function materialOutcomes(recipe, input, runes, jewels, chosen) {
  if (!input) return [];
  const sameRune = (t) => runes.filter((x) => x.tier === t);
  const sameJewel = (t) => jewels.filter((x) => x.tier === t);
  switch (recipe.op) {
    case 'RuneUp':
      return runes.filter((x) => x.name === input.next);
    case 'RuneTurn':
      return sameRune(input.tier).filter((x) => x.name !== input.name);
    case 'RuneSet':
      return sameRune(3);
    case 'RuneBreak':
      return sameRune(input.tier - 1)
        .sort((a, b) => b.index - a.index)
        .slice(0, 1);
    case 'RedTurn':
      return sameRune(6).filter((x) => x.name === chosen);
    case 'JewelUp':
    case 'JewelSplit':
      return sameJewel(input.tier + (recipe.op === 'JewelUp' ? 1 : -1)).filter(
        (x) => x.family === input.family,
      );
    case 'JewelPrism':
      return sameJewel(input.tier).filter((x) => x.family === 'Prism');
    case 'JewelTurn':
      return sameJewel(input.tier).filter((x) => x.family !== input.family);
    case 'RuneToJewel':
      return sameJewel(input.tier + 1);
    case 'JewelToRune':
      return sameRune(input.tier);
    default:
      return [];
  }
}
