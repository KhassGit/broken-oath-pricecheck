const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const officialManifest = require('./officialGameArt.json');

const scheme = 'oath-art';
const approved = Object.freeze({
  i_idol_ancestor: 'BrokenOath/UI/ItemIcons/Face3/T_ICN_idol_ancestor.uasset',
});
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const vdf = (name, value) =>
  [...value.matchAll(new RegExp('^\\s*"' + name + '"\\s+"([^"]+)"\\s*$', 'gm'))].map((m) => m[1]);

function parseInstalledBuild(manifest) {
  const build = vdf('buildid', manifest);
  if (
    vdf('installdir', manifest).join(';').toLowerCase() !== 'broken oath' ||
    vdf('StateFlags', manifest).join(';') !== '4' ||
    build.length !== 1 ||
    !/^[1-9]\d{0,14}$/.test(build[0])
  )
    return null;
  return build[0];
}

async function bounded(file, limit) {
  const st = await fs.lstat(file);
  if (!st.isFile() || st.size < 1 || st.size > limit) return null;
  const handle = await fs.open(file, 'r');
  try {
    const current = await handle.stat();
    if (!current.isFile() || current.size !== st.size) return null;
    const bytes = Buffer.alloc(current.size + 1);
    const { bytesRead } = await handle.read(bytes);
    return bytesRead === current.size ? bytes.subarray(0, bytesRead) : null;
  } finally {
    await handle.close();
  }
}

function readRevision(toc, manifest) {
  return Promise.all([
    fs.stat(toc, { bigint: true }),
    fs.stat(manifest, { bigint: true }),
    fs.stat(toc.replace(/\.utoc$/, '.ucas'), { bigint: true }),
  ]).then((stats) => stats.map((st) => [st.size, st.mtimeNs, st.ctimeNs].join(':')).join('|'));
}

async function loadFromCache(cache, steamapps, id) {
  if (!Object.hasOwn(approved, id)) return null;
  try {
    const source = path.join(steamapps, 'appmanifest_5452900.acf');
    const info = await bounded(source, 128 * 1024);
    if (!info) return null;
    const build = parseInstalledBuild(info.toString('utf8'));
    if (!build) return null;
    const candidates = (await fs.readdir(cache)).filter((name) =>
      new RegExp('^' + build + '-[0-9a-f]{16}$').test(name),
    );
    if (!candidates.length) return null;
    const toc = path.join(
      steamapps,
      'common/Broken Oath/BrokenOath/Content/Paks/BrokenOath-Windows.utoc',
    );
    const before = await readRevision(toc, source);
    if (!(await bounded(source, 128 * 1024))?.equals(info)) return null;
    const data = await bounded(toc, 16 * 1024 * 1024);
    if (!data) return null;
    const tocSha = sha256(data);
    const key = build + '-' + tocSha.slice(0, 16);
    if (!candidates.includes(key)) return null;
    const dir = path.join(cache, key);
    if (!(await fs.lstat(dir)).isDirectory()) return null;

    const serialized = await bounded(path.join(dir, 'manifest.json'), 4 * 1024 * 1024);
    if (!serialized) return null;
    const manifest = JSON.parse(serialized.toString('utf8'));
    const entry = manifest?.icons?.[id];
    const verifiedPath = approved[id];
    const { size, mtimeNs } = await fs.stat(toc.replace(/\.utoc$/, '.ucas'), { bigint: true });
    if (
      manifest.steamBuild !== build ||
      manifest.tocSha256 !== tocSha ||
      manifest.containerBytes !== String(size) ||
      manifest.containerUpdatedNs !== String(mtimeNs) ||
      entry?.path !== verifiedPath ||
      !/^[0-9a-f]{64}$/.test(entry.sha256) ||
      !/^[0-9a-f]{64}$/.test(manifest.uiRevisions?.[verifiedPath]) ||
      manifest.uiRevisions[verifiedPath] !== entry.sourceHash ||
      entry.file !== id + '-' + entry.sha256.slice(0, 16) + '.webp'
    )
      return null;
    const icon = await bounded(path.join(dir, entry.file), 512 * 1024);
    if (
      !icon ||
      icon.length < 20 ||
      icon.toString('ascii', 0, 4) !== 'RIFF' ||
      icon.toString('ascii', 8, 12) !== 'WEBP' ||
      icon.readUInt32LE(4) !== icon.length - 8 ||
      sha256(icon) !== entry.sha256 ||
      (await readRevision(toc, source)) !== before
    )
      return null;
    return icon;
  } catch {
    return null;
  }
}

async function steamLibraries() {
  const roots = new Set();
  if (process.env['ProgramFiles(x86)'])
    roots.add(path.join(process.env['ProgramFiles(x86)'], 'Steam'));
  if (process.platform === 'win32' && process.env.SystemRoot) {
    try {
      const { stdout } = await promisify(execFile)(
        path.join(process.env.SystemRoot, 'System32/reg.exe'),
        ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'],
        { windowsHide: true, timeout: 1000 },
      );
      const registry = /SteamPath\s+REG_SZ\s+([^\r\n]+)/i.exec(stdout)?.[1].trim();
      if (registry && /^[A-Z]:[\\/]/i.test(registry)) roots.add(path.normalize(registry));
    } catch {
      // The standard library may still exist if Steam's registry key is absent.
    }
  }
  const libraries = new Map();
  function add(root) {
    const dir = path.join(root, 'steamapps');
    libraries.set(dir.toLowerCase(), dir);
  }
  for (const root of roots) {
    add(root);
    try {
      const vdfBytes = await bounded(path.join(root, 'steamapps/libraryfolders.vdf'), 512 * 1024);
      for (const root of (vdfBytes && vdf('path', vdfBytes.toString('utf8'))) || []) {
        const candidate = root.replaceAll('\\\\', '\\');
        if (/^[A-Z]:[\\/]/i.test(candidate)) add(path.normalize(candidate));
      }
    } catch {
      // A missing library list does not invalidate the default library.
    }
  }
  return [...libraries.values()];
}

function registerGameArt(protocol, cache, bundled, findLibraries = steamLibraries, readOfficial) {
  const pending = new Map();
  protocol.handle(scheme, async (request) => {
    const publicId = /^oath-art:\/\/official\/([a-z0-9_]+)\.webp$/.exec(request.url)?.[1];
    if (publicId) {
      if (request.method !== 'GET' || !Object.hasOwn(officialManifest.items, publicId))
        return new Response(null, { status: 404 });
      try {
        const image = await readOfficial?.(publicId);
        if (image)
          return new Response(image, {
            headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'no-store' },
          });
        const fallback = officialManifest.items[publicId].fallback;
        const bundledImage = await fs.readFile(path.join(bundled, '..', fallback));
        return new Response(bundledImage, {
          headers: {
            'Content-Type': fallback.endsWith('.png') ? 'image/png' : 'image/webp',
            'Cache-Control': 'no-store',
          },
        });
      } catch {
        return new Response(null, { status: 404 });
      }
    }
    const match = /^oath-art:\/\/catalog\/([a-z0-9_]+)\.webp$/.exec(request.url);
    const id = match?.[1];
    if (request.method !== 'GET' || !Object.hasOwn(approved, id))
      return new Response(null, { status: 404 });

    async function choose() {
      if ((await fs.lstat(cache).catch(() => null))?.isDirectory()) {
        for (const dir of await findLibraries().catch(() => [])) {
          const image = await loadFromCache(cache, dir, id);
          if (image) return image;
        }
      }
      return fs.readFile(path.join(bundled, id + '.webp'));
    }
    if (!pending.has(id))
      pending.set(
        id,
        choose().finally(() => pending.delete(id)),
      );
    try {
      return new Response(await pending.get(id), {
        headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'no-store' },
      });
    } catch {
      return new Response(null, { status: 404 });
    }
  });
}

module.exports = { scheme, registerGameArt, parseInstalledBuild, loadFromCache };
