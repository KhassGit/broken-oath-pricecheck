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

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => report('Проверяю GitHub…'));
  autoUpdater.on('update-not-available', () => report('v' + version + ' · актуально', 'check'));
  autoUpdater.on('update-available', (info) => report('Загрузка v' + info.version));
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
  autoUpdater.on('update-downloaded', (info) => {
    readyVersion = info.version;
    state = { kind: 'update', action: 'install', version: readyVersion };
    send(state);
  });

  async function check() {
    if (checking || installing || readyVersion) return;
    checking = true;
    try {
      const result = await autoUpdater.checkForUpdates();
      await result?.downloadPromise;
    } catch {
      report('Повторить проверку GitHub', 'check');
    } finally {
      checking = false;
    }
  }
  setInterval(check, 5 * 60 * 1000).unref();
  check();
  return (action) => {
    if (action === 'state' && state) send(state);
    if (action === 'check') check();
    if (action === 'install' && readyVersion && !installing) {
      installing = true;
      report('Установка и перезапуск…');
      requestInstall(() => autoUpdater.quitAndInstall(true, true));
    }
  };
};
