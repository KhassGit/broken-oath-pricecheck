const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');
const exec = promisify(execFile);

// A single import serves windows opened together. Each subsequent Wiki opening
// checks the installation again, including Steam libraries moved since launch.
exports.registerWikiData = (ipcMain) => {
  let pending, patchFile, marker;
  const stamp = async () => {
    const stat = await require('node:fs/promises').stat(patchFile);
    return stat.size + ':' + stat.mtimeMs;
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
        patchFile = path.join(data.root, 'Gameplay', 'changed_patch.json');
        marker = await stamp();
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
