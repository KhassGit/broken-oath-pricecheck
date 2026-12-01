import data from './gameIndex.json';
import { itemIcon } from '../marketArt';
import art from '../ladderArt.json';

const records = (items, category, group) =>
  items.map((entry) => {
    const skill = group === 'active';
    const base = category === 'bases';
    const sprite = skill ? art.gem.idx[entry.id] : undefined;
    const imageSrc = base ? itemIcon(entry.id) : skill ? '' : itemIcon('support_' + entry.id);
    return {
      ...entry,
      category,
      group: group || entry.slot,
      title: entry.name,
      recipe: entry.kind || entry.name,
      imageSrc: imageSrc || './currency/oathshard.png',
      sprite,
      keys: [entry.id, ...entry.tags, ...(entry.home || []), ...Object.values(entry.stats)].join(
        ' ',
      ),
      reference: true,
    };
  });
export const gameEntries = [
  ...records(data.gems, 'gems', 'active'),
  ...records(data.supports, 'gems', 'support'),
  ...records(data.bases, 'bases'),
];
export const supportById = new Map(
  gameEntries.filter((x) => x.group === 'support').map((x) => [x.id, x]),
);
