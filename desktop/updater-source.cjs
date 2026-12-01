const { autoUpdater } = require('electron-updater');

exports.setup = (send, version, requestInstall, diagnostic = () => {}) => {
  let state, target;
  let checking = false;
  let readyVersion;
  let installing = false;
  const report = (message, action = '') => {
    state = { kind: 'update', message, action };
    send(state);
  };

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('download-progress', (progress) =>
    report('Обновление · ' + Math.floor(progress.percent) + '%'),
  );
  function failed(error) {
    const reason = String(error?.code || error?.message || '');
    const code =
      reason
        .match(
          /\b(?:ERR_[A-Z_]+|E(?:ACCES|PERM|NOSPC|CONNRESET|NOTFOUND|TIMEDOUT)|HTTP[_ ]?[45]\d{2})\b/i,
        )?.[0]
        ?.toUpperCase() || 'UNKNOWN';
    diagnostic('failed', target, code);
    console.error('Application update failed:', error?.code || error?.message);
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
    if (checking || installing) return;
    checking = true;
    try {
      if (!readyVersion) report('Проверяю GitHub…');
      const result = await autoUpdater.checkForUpdates();
      if (!result?.isUpdateAvailable) {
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
      if (/^\[critical\](?:\s|$)/i.test(info.releaseName || '')) install();
      else {
        state = { kind: 'update', action: 'install', version: readyVersion };
        send(state);
      }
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
  };
};
