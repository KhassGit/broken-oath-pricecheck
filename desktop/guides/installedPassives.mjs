// Replace the bundled snapshot only when the installed scanner supplied a complete table.
export function applyPassiveStatSources(bundled, installed) {
  if (!installed || typeof installed !== 'object' || Array.isArray(installed)) return;
  const entries = Object.entries(installed);
  if (
    !entries.length ||
    !entries.every(
      ([key, rows]) =>
        /^[A-Za-z0-9_]+$/.test(key) &&
        key !== '__proto__' &&
        Array.isArray(rows) &&
        rows.length > 0 &&
        rows.every(
          (row) =>
            Array.isArray(row) &&
            row.length === 6 &&
            row.slice(0, 3).every((part) => typeof part === 'string') &&
            Array.isArray(row[3]) &&
            row[3].every((tag) => typeof tag === 'string') &&
            Number.isFinite(row[4]) &&
            Number.isInteger(row[5]) &&
            row[5] > 0,
        ),
    )
  )
    return;
  for (const key of Object.keys(bundled)) delete bundled[key];
  for (const [key, rows] of entries) bundled[key] = rows;
  return true;
}

// Import the installed data first, without making it a dependency of the public slice.
export async function loadWikiSources(
  readInstalled,
  readPublic,
  applyInstalled,
  applyPublic,
  warn,
) {
  const sources = await Promise.allSettled([
    Promise.resolve().then(readInstalled),
    Promise.resolve().then(readPublic),
  ]);
  const names = ['installed', 'public'];
  const apply = [applyInstalled, applyPublic];
  for (const [i, source] of sources.entries()) {
    try {
      if (source.status === 'rejected') throw source.reason;
      apply[i](source.value);
    } catch (error) {
      warn(names[i], error);
    }
  }
}
