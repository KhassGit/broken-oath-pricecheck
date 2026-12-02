import catalogue from './cubeItems.json';
import { itemIcon } from '../marketArt';
const baseById = new Map(catalogue.bases.map((b) => [b.id, b]));
export function uniqueTooltip(item, base, uid, name, kind) {
  const info = baseById.get(base);
  return {
    title: name,
    unique: true,
    uid,
    imageSrc: itemIcon(base, uid),
    kind: kind + ' · ' + (info?.name || base),
    imp: [
      ...(info?.implicit || []).map((text) => ({ text, tags: ['Implicit'] })),
      ...(item?.lines || []).map((line) => ({
        text: line.label.replace(
          /\bX\b/g,
          String(line.lo === line.hi ? line.lo : line.lo + '–' + line.hi),
        ),
        tags: ['Unique'],
      })),
    ],
  };
}
