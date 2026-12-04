const fs = require('node:fs/promises');
const path = require('node:path');

async function readOptional(file) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function readLeagueSnapshots(dir, reportId, defaults) {
  const base = path.join(dir, 'personal-stats-' + reportId);
  const file = base + '.league-v2.json';
  // A new namespace ensures the previous app and incomplete replays cannot overwrite history.
  const globalFile = path.join(dir, 'personal-stats-v1.json');
  const legacyFiles = [];
  for (const candidate of new Set([base + '.json', globalFile])) {
    if (
      await fs.stat(candidate).then(
        (stat) => stat.isFile(),
        () => false,
      )
    )
      legacyFiles.push(candidate);
  }
  let state = await readOptional(file);
  if (!state) {
    for (const candidate of legacyFiles) {
      const legacy = await readOptional(candidate).catch(() => null);
      if (!legacy) continue;
      state = {
        sessions: {},
        settings: { ...defaults, ...legacy.settings },
        gameFiles: legacy.gameFiles,
      };
      break;
    }
  }
  return { file, state: state || { sessions: {}, settings: { ...defaults } }, legacyFiles };
}

module.exports = { readLeagueSnapshots };
