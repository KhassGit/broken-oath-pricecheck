export const slotRules = ['Affix', 'Prefix', 'Suffix'].map((name, slotIndex) => ({
  key: 'empty-' + name.toLowerCase(),
  label: 'Empty ' + name,
  side: 'Pseudo',
  ids: [],
  slotIndex,
  aliases: [
    'open ' + name,
    'free ' + name,
    ['свободные аффиксы', 'свободные префиксы', 'свободные суффиксы'][slotIndex],
  ],
}));
