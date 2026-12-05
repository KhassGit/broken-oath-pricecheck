const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');
const exec = promisify(execFile);

// A single import serves windows opened together. Each subsequent Wiki opening
// checks the installation again, including Steam libraries moved since launch.
exports.registerWikiData = (ipcMain, userData, fetcher, { channelOrigin } = {}) => {
  const publicPassives = createPublicWikiPassives(
    path.join(userData, 'wiki-public-passives-v1.json'),
    fetcher,
  );
  // The packaged default has no channel origin; tests inject their fixture here.
  const channel = channelOrigin
    ? require('./wiki-passive-channel.cjs').createWikiPassiveChannel(
        channelOrigin,
        path.join(userData, 'wiki-passive-channel-v1.json'),
        { fetcher },
      )
    : null;
  ipcMain.handle('public-wiki-passives', async () => {
    if (!channel) return publicPassives();
    const [snapshot, direct] = await Promise.all([channel(), publicPassives()]);
    if (!snapshot) return direct;
    const { build, hotfix, updated } = snapshot.source;
    const comparison = direct ? comparePassiveVersion(snapshot.source, direct) : 1;
    if (
      comparison < 0 ||
      (comparison === 0 && snapshot.cached && !direct.cached && direct.nodes.length)
    )
      return direct;
    return {
      build,
      hotfix,
      updated,
      passives: snapshot.passives,
      nodes: snapshot.nodes,
      cached: snapshot.cached,
      channelSnapshot: true,
    };
  });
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

const passiveApi = 'https://api.playbrokenoath.com/v1/game-data/';
const refreshInterval = 5 * 60 * 1000;
const maxTree = 4 * 1024 * 1024;

async function readJsonBody(response, limit) {
  if (!response.ok || !response.body) throw new Error('Public Wiki data unavailable');
  const chunks = [];
  let size = 0;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw new Error('Public Wiki data exceeds limit');
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function selectPassiveIndex(index) {
  if (
    index?.schema !== 2 ||
    !Number.isSafeInteger(index.game_build) ||
    index.game_build < 1 ||
    !Number.isSafeInteger(index.hotfix) ||
    index.hotfix < 0 ||
    !Number.isFinite(Date.parse(index.game_data_updated_at)) ||
    !Array.isArray(index.files) ||
    !index.files.includes('passive_tree.json')
  )
    throw new Error('Unknown public Wiki schema');
  return { build: index.game_build, hotfix: index.hotfix, updated: index.game_data_updated_at };
}

function projectPublicPassives(tree) {
  if (!Array.isArray(tree?.nodes) || !tree.nodes.length) throw new Error('Missing passive tree');
  const groups = new Map();
  for (const node of tree.nodes) {
    if (!node || node.Id === 'hidden' || node.Name === 'hidden') continue;
    if (!Array.isArray(node.Mods) && node.Mods !== undefined) throw new Error('Invalid passives');
    for (const mod of node.Mods || []) {
      if (mod?.Stat === 'hidden' || mod?.Mode === 'hidden' || mod?.Tags?.includes?.('hidden'))
        continue;
      if (
        typeof node.Id !== 'string' ||
        typeof node.Name !== 'string' ||
        typeof node.Region !== 'string' ||
        typeof mod?.Stat !== 'string' ||
        !/^[A-Za-z0-9_]+$/.test(mod.Stat) ||
        mod.Stat === '__proto__' ||
        typeof mod.Mode !== 'string' ||
        !Array.isArray(mod.Tags) ||
        !mod.Tags.every((tag) => typeof tag === 'string') ||
        !Number.isFinite(mod.Value)
      )
        throw new Error('Invalid passive modifier');
      const key = JSON.stringify([mod.Stat, node.Name, node.Region, mod.Mode, mod.Tags, mod.Value]);
      if (!groups.has(key)) groups.set(key, new Set());
      groups.get(key).add(node.Id);
    }
  }
  if (!groups.size) throw new Error('Empty passive tree');
  const table = Object.create(null);
  for (const [key, ids] of groups) {
    const [stat, ...row] = JSON.parse(key);
    (table[stat] ||= []).push([...row, ids.size]);
  }
  return table;
}

// The Wiki displays the public tree's descriptions and trade-offs, not derived formulas.
const kinds = new Set(['Attribute', 'Choice', 'Keystone', 'Notable', 'Small', 'Socket']);
const publicText = (value) => (typeof value === 'string' ? value.trim().replaceAll('|', '｜') : '');

function projectPassiveWikiNodes(tree) {
  const nodes = [];
  const ids = new Set();
  for (const node of tree.nodes) {
    if (
      !kinds.has(node?.Kind) ||
      !/^[\w-]+$/.test(node.Id ?? '') ||
      node.Id === 'hidden' ||
      ids.has(node.Id)
    )
      continue;
    const name = publicText(node.Name);
    if (!name || name.toLowerCase() === 'hidden') continue;
    const text = publicText(node.Text);
    const price = publicText(node.Price);
    const mods = (node.Mods || [])
      .filter(
        ({ Stat, Mode, Tags, Value }) =>
          Stat !== 'hidden' &&
          Mode !== 'hidden' &&
          !Tags.includes('hidden') &&
          Number.isFinite(Value),
      )
      .map(({ Stat, Mode, Tags, Value }) => [
        publicText(Stat),
        publicText(Mode),
        Tags.map(publicText).join(', '),
        Value,
      ]);
    if (!text && !price && !mods.length) continue;
    ids.add(node.Id);
    nodes.push({
      id: node.Id,
      name,
      kind: node.Kind,
      region: publicText(node.Region),
      ...(text && { text }),
      ...(price && { price }),
      ...(!text && mods.length && { mods }),
    });
  }
  if (!nodes.some((node) => node.kind === 'Keystone' && node.text))
    throw new Error('Missing public Keystone descriptions');
  return nodes;
}

function comparePassiveVersion(a, b) {
  return a.build - b.build || a.hotfix - b.hotfix || Date.parse(a.updated) - Date.parse(b.updated);
}

function createPublicWikiPassives(cacheFile, fetcher = globalThis.fetch, now = Date.now) {
  const fs = require('node:fs/promises');
  let pending;
  let lastCheck = -Infinity;
  let snapshot;
  let result;
  return () => {
    pending ??= (async () => {
      if (now() - lastCheck < refreshInterval) return result;
      lastCheck = now();
      if (!snapshot) {
        try {
          if ((await fs.stat(cacheFile)).size > maxTree) throw new Error('Wiki cache too large');
          const saved = JSON.parse(await fs.readFile(cacheFile, 'utf8'));
          if (
            [1, 2].includes(saved.schema) &&
            Number.isSafeInteger(saved.build) &&
            Number.isSafeInteger(saved.hotfix) &&
            Number.isFinite(Date.parse(saved.updated))
          )
            snapshot = {
              schema: saved.schema,
              build: saved.build,
              hotfix: saved.hotfix,
              updated: saved.updated,
              passives: projectPublicPassives(saved.tree),
              nodes: saved.schema === 2 ? projectPassiveWikiNodes(saved.tree) : [],
              tree: saved.tree,
            };
        } catch {
          /* No valid saved snapshot yet. */
        }
      }
      const show = (cached) => {
        if (!snapshot) return null;
        const { build, hotfix, updated, passives, nodes } = snapshot;
        return { build, hotfix, updated, passives, nodes, cached };
      };
      try {
        const signal = AbortSignal.timeout(2800);
        const get = async (name, size) =>
          readJsonBody(
            await fetcher(passiveApi + name, { signal, redirect: 'error', credentials: 'omit' }),
            size,
          );
        const readIndex = async () => selectPassiveIndex(await get('index.json', 128 * 1024));
        const first = await readIndex();
        const comparison = snapshot ? comparePassiveVersion(first, snapshot) : 1;
        if (comparison < 0) return (result = show(true));
        if (comparison === 0 && snapshot.schema === 2) return (result = show(false));
        const raw = await get('passive_tree.json', maxTree);
        // Keep only the public fields required to build the passive rows.
        const tree = {
          nodes: raw.nodes.map((node) => ({
            Id: node.Id,
            Name: node.Name,
            Region: node.Region,
            Kind: node.Kind,
            Text: node.Text,
            Price: node.Price,
            Mods: node.Mods?.map((mod) => ({
              Stat: mod.Stat,
              Mode: mod.Mode,
              Tags: mod.Tags,
              Value: mod.Value,
            })),
          })),
        };
        const passives = projectPublicPassives(tree);
        const nodes = projectPassiveWikiNodes(tree);
        if (comparePassiveVersion(await readIndex(), first) !== 0)
          throw new Error('Public Wiki data changed during refresh');
        snapshot = { schema: 2, ...first, tree, passives, nodes };
        try {
          await fs.writeFile(cacheFile + '.tmp', JSON.stringify({ schema: 2, ...first, tree }));
          await fs.rename(cacheFile + '.tmp', cacheFile);
        } catch {
          /* A read-only profile can still run with live data. */
        }
        return (result = show(false));
      } catch {
        return (result = show(true));
      }
    })().finally(() => {
      pending = undefined;
    });
    return pending;
  };
}

exports.createPublicWikiPassives = createPublicWikiPassives;
exports.projectPublicPassives = projectPublicPassives;
exports.projectPassiveWikiNodes = projectPassiveWikiNodes;
