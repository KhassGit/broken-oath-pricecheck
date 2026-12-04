const fs = require('node:fs/promises');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

function personaForFolder(text, folder) {
  const account = /^(\d{17})(?:_[a-z0-9]+)?$/i.exec(folder || '')?.[1];
  if (!account) return;
  const tokens = text.match(/"(?:\\.|[^"\\])*"|[{}]/g) || [];
  const start = tokens.findIndex(
    (token, i) => token === '"' + account + '"' && tokens[i + 1] === '{',
  );
  if (start < 0) return;
  for (let i = start + 2; i + 1 < tokens.length && tokens[i] !== '}'; i += 2) {
    if (tokens[i] !== '"PersonaName"') continue;
    const value = tokens[i + 1]
      .slice(1, -1)
      .replace(/\\(["\\])/g, '$1')
      .trim();
    if (value && value.length <= 96 && Array.from(value).every((char) => char >= ' ')) return value;
  }
}
async function steamPersona(folder) {
  if (!folder) return;
  try {
    const { stdout } = await promisify(execFile)(
      'reg.exe',
      ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'],
      { windowsHide: true, timeout: 3000 },
    );
    const root = /REG_SZ\s+([^\r\n]+)/.exec(stdout)?.[1]?.trim();
    if (root)
      return personaForFolder(
        await fs.readFile(path.join(root, 'config', 'loginusers.vdf'), 'utf8'),
        folder,
      );
  } catch {
    /* Steam may not be installed. */
  }
}
module.exports = { steamPersona, personaForFolder };
