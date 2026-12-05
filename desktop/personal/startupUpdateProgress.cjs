const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const labels = {
  ru: [
    'Обновление oath.tools',
    'Скачиваем новую версию',
    'После установки тулза откроется сама.',
    'Устанавливаем обновление',
  ],
  en: [
    'Updating oath.tools',
    'Downloading the new version',
    'oath.tools will reopen after installing.',
    'Installing the update',
  ],
  zh: [
    '正在更新 oath.tools',
    '正在下载新版本',
    '安装后 oath.tools 将自动重新打开。',
    '正在安装更新',
  ],
  ko: [
    'oath.tools 업데이트',
    '새 버전 다운로드 중',
    '설치가 끝나면 oath.tools가 다시 열립니다.',
    '업데이트 설치 중',
  ],
};

function startupProgress(app, BrowserWindow, icon) {
  let window;
  let language;
  const keepAppOpen = () => {};
  function show({ version, percent, installing }) {
    if (!window) {
      try {
        language = readFileSync(join(app.getPath('userData'), 'language.txt'), 'utf8').trim();
      } catch {
        /* Fall back to the system language. */
      }
      language = Object.hasOwn(labels, language) ? language : app.getLocale?.().slice(0, 2);
    }
    const [title, downloading, detail, installingText] = labels[language] || labels.en;
    if (!window) {
      // The progress window is the only window until the real app is opened.
      app.on('window-all-closed', keepAppOpen);
      window = new BrowserWindow({
        width: 410,
        height: 155,
        show: false,
        resizable: false,
        minimizable: false,
        maximizable: false,
        closable: false,
        title,
        icon,
        webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
      });
      const html =
        '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>body{background:#15232b;color:#e5edf0;font:15px system-ui;margin:24px}strong{color:#f7ce84;font-size:19px}p{color:#abc6cf}</style><strong>' +
        downloading +
        '</strong><p>' +
        detail +
        '</p>';
      window.on('page-title-updated', (event) => event.preventDefault());
      window.once('ready-to-show', () => {
        if (window && !window.isDestroyed()) window.showInactive();
      });
      window.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html)).catch(() => {});
    }
    const ratio = Number.isFinite(percent) ? Math.min(1, Math.max(0, percent / 100)) : 2;
    window.setTitle(
      (installing ? installingText : title) +
        ' · v' +
        version +
        (ratio <= 1 ? ' · ' + Math.floor(ratio * 100) + '%' : ''),
    );
    window.setProgressBar(ratio, { mode: ratio > 1 ? 'indeterminate' : 'normal' });
  }
  async function close() {
    if (window && !window.isDestroyed()) window.destroy();
    window = undefined;
    await new Promise((resolve) => setImmediate(resolve));
    app.removeListener('window-all-closed', keepAppOpen);
  }
  return {
    show: (state) => {
      try {
        show(state);
      } catch {
        /* Startup continues with no status window. */
      }
    },
    close,
  };
}
module.exports = { startupProgress };
