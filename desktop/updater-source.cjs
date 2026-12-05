const { autoUpdater } = require('electron-updater');
const { lstatSync, writeFileSync } = require('node:fs');
const { join, dirname } = require('node:path');
const { updateBeforeOpen } = require('./personal/safeStartupUpdate.cjs');
const { probeBrokenOath } = require('./personal/gameRunning.cjs');
const stableVersion = /^\d+\.\d+\.\d+$/;

exports.startup = async (app, progress, signal) => {
  if (process.platform !== 'win32' || !app.isPackaged) return false;
  // Portable builds must not silently install over an existing copy.
  const uninstaller = join(dirname(app.getPath('exe')), 'Uninstall oath.tools.exe');
  try {
    if (!lstatSync(uninstaller).isFile()) return false;
  } catch {
    return false;
  }
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.disableWebInstaller = true;
  autoUpdater.allowPrerelease = false;
  const marker = (version) =>
    join(app.getPath('userData'), 'startup-update-' + version + '.attempted');
  return updateBeforeOpen({
    check: () => autoUpdater.checkForUpdates(),
    shouldAttempt: (info) =>
      stableVersion.test(info?.version) &&
      !lstatSync(marker(info.version), { throwIfNoEntry: false }),
    download: async (result, onProgress) => {
      autoUpdater.on('download-progress', onProgress);
      try {
        await autoUpdater.downloadUpdate(result.cancellationToken);
      } finally {
        autoUpdater.removeListener('download-progress', onProgress);
      }
    },
    restart: (info) => {
      // If the installer failed after launching, don't relaunch it in a startup loop.
      writeFileSync(marker(info.version), '', { flag: 'wx' });
      if (!autoUpdater.install(true, true)) return false;
      app.quit();
      return true;
    },
    progress,
    signal,
  });
};

exports.setup = (send, version, requestInstall, diagnostic = () => {}) => {
  let state, target;
  let checking = false;
  let readyVersion;
  let installing = false;
  let quitting = false;
  const report = (message, action = '') => {
    state = { kind: 'update', message, action };
    send(state);
  };

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.disableWebInstaller = true;
  autoUpdater.on('download-progress', ({ percent }) => {
    if (Number.isFinite(percent)) {
      report('Обновление · ' + Math.min(100, Math.max(0, Math.floor(percent))) + '%');
    }
  });
  function failed(error) {
    const reason = String(error?.code || error?.message || '');
    const code =
      reason
        .match(
          /\b(?:ERR_[A-Z_]+|E(?:ACCES|PERM|NOSPC|CONNRESET|NOTFOUND|TIMEDOUT)|HTTP[_ ]?[45]\d{2})\b/i,
        )?.[0]
        ?.toUpperCase() || 'UNKNOWN';
    console.error('Application update failed:', error?.code || error?.message);
    if (checking && readyVersion && !installing) return;
    diagnostic('failed', target, code);
    installing = false;
    readyVersion = undefined;
    report('Повторить проверку GitHub', 'check');
  }
  autoUpdater.on('error', failed);
  function install() {
    if (!readyVersion || installing) return;
    installing = true;
    diagnostic('installing', readyVersion);
    report('Установка и перезапуск…');
    requestInstall(() => autoUpdater.quitAndInstall(true, true));
  }
  async function check() {
    if (checking || installing || quitting) return;
    checking = true;
    try {
      if (!readyVersion) report('Проверяю GitHub…');
      const result = await autoUpdater.checkForUpdates();
      if (result == null) {
        if (!readyVersion) report('Повторить проверку GitHub', 'check');
        return;
      }
      if (!result.isUpdateAvailable) {
        if (!readyVersion) report('v' + version + ' · актуально', 'check');
        return;
      }
      const info = result.updateInfo;
      target = info.version;
      if (readyVersion !== info.version) {
        readyVersion = undefined;
        report('Загрузка v' + info.version);
        diagnostic('downloading', target);
        await autoUpdater.downloadUpdate();
        readyVersion = info.version;
        diagnostic('ready', target);
      }
      // Even critical updates are not applied automatically during a running session.
      state = { kind: 'update', action: 'install', version: readyVersion };
      send(state);
    } catch (error) {
      failed(error);
    } finally {
      checking = false;
    }
  }
  setInterval(check, 5 * 60 * 1000).unref();
  check();
  return (action) => {
    if (action === 'state' && state) send(state);
    if (action === 'check') check();
    if (action === 'install') install();
    if (action === 'quit') {
      // A real, player-initiated quit may use the already prepared installer.
      // Windows shutdown and ordinary tray hides don't enter this branch.
      if (installing || quitting) return;
      quitting = true;
      if (!readyVersion) return requestInstall();
      const versionToInstall = readyVersion;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 950);
      probeBrokenOath(controller.signal)
        .then((status) => {
          if (
            status === 'closed' &&
            !controller.signal.aborted &&
            !installing &&
            readyVersion === versionToInstall
          ) {
            installing = true;
            diagnostic('installing', readyVersion);
            requestInstall(() => autoUpdater.install(true, false));
          } else if (!installing) requestInstall();
        })
        .finally(() => clearTimeout(timeout));
    }
  };
};
