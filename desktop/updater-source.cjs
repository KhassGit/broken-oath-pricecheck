const { autoUpdater } = require('electron-updater');

exports.setup = (send, version, requestInstall) => {
  let state;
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
    console.error('Application update failed:', error?.code || error?.message);
    installing = false;
    readyVersion = undefined;
    report('Повторить проверку GitHub', 'check');
  }
  autoUpdater.on('error', failed);
  function install() {
    if (!readyVersion || installing) return;
    installing = true;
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
      if (readyVersion !== info.version) {
        readyVersion = undefined;
        report('Загрузка v' + info.version);
        await autoUpdater.downloadUpdate();
        readyVersion = info.version;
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
