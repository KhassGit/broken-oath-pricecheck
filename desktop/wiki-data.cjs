const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');
const exec = promisify(execFile);

// A single import serves windows opened together. Each subsequent Wiki opening
// checks the installation again, including Steam libraries moved since launch.
exports.registerWikiData = (ipcMain) => {
  let pending, patchFile, marker;
  const stamp = async () => {
    const fs = require('node:fs/promises');
    const files = [
      '../Binaries/Win64/BrokenOath-Win64-Shipping.exe',
      '../Content/Paks/BrokenOath-Windows.pak',
    ];
    for (const dir of ['Gameplay', 'Rifts', 'Items', 'Catalog', 'Zones', 'UI']) {
      for (const file of await fs.readdir(path.join(patchFile, dir), { recursive: true }))
        if (file.endsWith('.json')) files.push(path.join(dir, file));
    }
    return (
      await Promise.all(
        files.sort().map(async (file) => {
          const st = await fs.stat(path.join(patchFile, file)).catch(() => null);
          return [file, st?.size, st?.mtimeMs].join(':');
        }),
      )
    ).join('\n');
  };
  ipcMain.handle('wiki-patch-changed', async () => {
    if (!patchFile) return false;
    try {
      return (await stamp()) !== marker;
    } catch {
      return false;
    }
  });
  ipcMain.handle('installed-wiki-data', () => {
    pending ??= exec(path.join(process.resourcesPath, 'scanner', 'scanner.exe'), ['--wiki-data'], {
      windowsHide: true,
      timeout: 30000,
      maxBuffer: 32 * 1024 * 1024,
      encoding: 'utf8',
    })
      .then(async ({ stdout }) => {
        const data = JSON.parse(stdout);
        if (!data) return null;
        patchFile = data.root;
        marker = await stamp().catch(() => null);
        delete data.root;
        return data;
      })
      .catch(() => null)
      .finally(() => {
        pending = undefined;
      });
    return pending;
  });
};
