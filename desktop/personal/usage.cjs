const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
function startUsage(app, ipcMain, testMode, readFarm) {
  const file = path.join(app.getPath('userData'), 'usage.json');
  let state = { enabled: true };
  try {
    state = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') state = { enabled: false };
  }
  const save = () => {
    fs.writeFileSync(file + '.tmp', JSON.stringify(state));
    fs.renameSync(file + '.tmp', file);
  };
  let controller;
  ipcMain.handle('usage-setting', (_, enabled) => {
    if (typeof enabled === 'boolean') {
      state.enabled = enabled;
      state.shareHero = enabled;
      if (!enabled) {
        controller?.abort();
        delete state.scans;
        delete state.views;
      }
      save();
    }
    return state.enabled === true;
  });
  ipcMain.handle('usage-hero', (_, value) => {
    if (typeof value === 'boolean') {
      state.shareHero = value && state.enabled;
      save();
    }
    return state.shareHero === true;
  });
  const url = require('./usage-endpoint.json').url;
  if (testMode || !app.isPackaged || !url || !url.startsWith('https://')) return () => {};
  const sections = ['home', 'market', 'ladder', 'guides', 'hud', 'item-detail'];
  ipcMain.on('usage-view', (_, section) => {
    if (!state.enabled || !sections.includes(section)) return;
    const today = Math.floor(Date.now() / 86400000);
    state.views ??= {};
    for (const key of Object.keys(state.views)) if (+key < today - 6) delete state.views[key];
    const views = (state.views[today] ??= {});
    views[section] = Math.min(100000, (views[section] || 0) + 1);
    try {
      save();
    } catch {
      /* Optional statistics. */
    }
  });
  function buckets() {
    const today = Math.floor(Date.now() / 86400000);
    state.scans ??= {};
    for (const key of Object.keys(state.scans))
      if (Number(key) < today - 6 || Number(key) > today) delete state.scans[key];
    return state.scans;
  }
  async function send() {
    const day = new Date().toISOString().slice(0, 10);
    if (!state.enabled || controller) return;
    controller = new AbortController();
    const timeout = setTimeout(() => controller?.abort(), 15000);
    try {
      if (!state.id) {
        state.id = randomUUID();
        save();
      }
      const farm = await Promise.resolve(readFarm()).catch(() => null);
      if (farm && !state.shareHero) delete farm.hero;
      const response = await fetch(url, {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: state.id,
          version: app.getVersion(),
          scans: buckets(),
          views: state.views || {},
          farm,
        }),
        signal: controller.signal,
      });
      if (response.ok) {
        state.lastDay = day;
        save();
      }
    } catch {
      /* Retry on the next timer tick. */
    } finally {
      clearTimeout(timeout);
      controller = undefined;
    }
  }
  setTimeout(send, 20000).unref();
  setInterval(send, 300000).unref();
  return (success) => {
    if (!state.enabled) return;
    const day = Math.floor(Date.now() / 86400000);
    const counts = (buckets()[day] ??= [0, 0]);
    const index = success ? 0 : 1;
    counts[index] = Math.min(100000, counts[index] + 1);
    try {
      save();
    } catch {
      /* Statistics must not interrupt a price check. */
    }
  };
}
module.exports = { startUsage };
