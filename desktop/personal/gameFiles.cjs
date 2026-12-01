const fs = require('node:fs/promises');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

function launchPath(command, flag, cwd) {
  const match = new RegExp(
    '(?:^|\\s)(?:"-' + flag + '=([^"]+)"|-' + flag + '=(?:"([^"]+)"|(\\S+)))',
    'i',
  ).exec(command);
  const value = match && (match[1] || match[2] || match[3]);
  return (
    value && (path.isAbsolute(value) ? path.normalize(value) : cwd && path.resolve(cwd, value))
  );
}

async function probeGame() {
  const script = [
    '[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)',
    '$game=Get-CimInstance Win32_Process -Filter "Name=\'BrokenOath-Win64-Shipping.exe\'" | Sort-Object CreationDate -Descending | Select-Object -First 1 ExecutablePath,CommandLine',
    "[pscustomobject]@{local=[Environment]::GetFolderPath('LocalApplicationData');game=$game}|ConvertTo-Json -Compress",
  ].join(';');
  const { stdout } = await promisify(execFile)(
    path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-Command', script],
    { windowsHide: true, timeout: 6000, encoding: 'utf8' },
  );
  return JSON.parse(stdout.replace(/^\uFEFF/, ''));
}
async function resolveGameFiles({ local, game }, last, override) {
  const pair = (saved) => ({ saved, log: path.join(saved, 'Logs', 'BrokenOath.log') });
  if (override) return pair(path.resolve(override));
  const cwd = game?.ExecutablePath && path.dirname(game.ExecutablePath);
  const command = game?.CommandLine || '';
  const user = launchPath(command, 'userdir', cwd);
  const explicitLog = launchPath(command, 'abslog', cwd);
  const standard = pair(path.join(local, 'BrokenOath', 'Saved'));
  const roots = [
    ...(user ? [path.join(user, 'Saved'), user] : []),
    standard.saved,
    ...(cwd ? [path.resolve(cwd, '../../Saved')] : []),
  ];
  const candidates = [...new Set(roots)].map(pair);
  if (explicitLog) {
    if (path.basename(path.dirname(explicitLog)).toLowerCase() === 'logs')
      candidates.unshift(pair(path.dirname(path.dirname(explicitLog))));
    for (const candidate of candidates) {
      if ((await fs.stat(path.join(candidate.saved, 'SaveGames')).catch(() => null))?.isDirectory())
        return { ...candidate, log: explicitLog };
    }
    return { ...candidates[0], log: explicitLog };
  }
  if (!game && last?.saved && last?.log) candidates.push(last);
  const files = await Promise.all(
    candidates.map(async (c) => ({ c, stamp: (await fs.stat(c.log).catch(() => null))?.mtimeMs })),
  );
  const existing = files.filter((f) => f.stamp != null);
  if (user) {
    const active = existing.find(
      (f) => f.c.saved === user || f.c.saved === path.join(user, 'Saved'),
    );
    return active?.c || candidates[0];
  }
  existing.sort((a, b) => b.stamp - a.stamp);
  return existing[0]?.c || standard;
}
module.exports = { probeGame, resolveGameFiles };
