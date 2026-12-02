export function riftContent(visit) {
  if (!visit) return '';
  const zone = visit.zone || '';
  if (/catacombs/i.test(zone) || visit.mode === 'catacombs') return 'Ancient Catacombs';
  if (/tundra desert/i.test(zone) || visit.mode === 'tundra') return 'Tundra Desert';
  if (/gnome realms/i.test(zone) || visit.mode === 'gnome') return 'Gnome Realms';
  if (/pinnacle/i.test(zone) || visit.mode === 'pinnacle' || visit.kind === 'pinnacle')
    return 'Pinnacle';
  if (zone === 'The Core' || visit.kind === 'core' || visit.mode === 'core') return 'The Core';
  if (visit.mode && visit.mode !== 'rupture') return visit.mode;
  return zone || visit.kind ? 'Rupture Map' : '';
}
