import { formatUniqueMod, hasDisplayableUniqueMod } from './formatUniqueMod.mjs';
import { baseProperties } from './baseProperties.mjs';
import { locale } from '../locale';
import catalogue from './cubeItems.json';
import { itemIcon } from '../marketArt';
const baseById = new Map(catalogue.bases.map((b) => [b.id, b]));
export function uniqueTooltip(item, base, uid, name, kind) {
  const info = baseById.get(base);
  return {
    title: uid?.endsWith('_primal') && !name.endsWith(' · Primal') ? name + ' · Primal' : name,
    unique: true,
    uid,
    imageSrc: itemIcon(base, uid),
    kind: kind + ' · ' + (info?.name || base),
    imp: [
      ...baseProperties(base, locale.value).map((text) => ({
        text,
        tags: [locale.value === 'ru' ? 'База' : 'Base'],
      })),
      ...(info?.implicit || []).map((text) => ({ text, tags: ['Implicit'] })),
      ...(item?.lines || []).filter(hasDisplayableUniqueMod).map((line) => ({
        text: formatUniqueMod(line),
        tags: ['Unique'],
      })),
    ],
  };
}
