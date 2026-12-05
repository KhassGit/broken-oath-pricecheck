const { createHash, randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const { dirname, join } = require('node:path');
const baseline = require('./guides/passiveStatSourcesVersion.json');

const LIMIT = 4 * 1024 * 1024;
const MANIFEST_LIMIT = 8192;
const digest = (data) => createHash('sha256').update(data).digest('hex');
const compare = (a, b) =>
  a.build - b.build || a.hotfix - b.hotfix || Date.parse(a.updated) - Date.parse(b.updated);
const own = (o, k) => Object.hasOwn(o, k);
const string = (s, max = 1024) => typeof s === 'string' && s.length <= max;

function parseManifest(bytes) {
  const m = JSON.parse(bytes.toString('utf8'));
  const s = m?.source;
  const p = m?.payload;
  if (
    m?.schema !== 1 ||
    !s ||
    !p ||
    !Number.isSafeInteger(s.build) ||
    s.build < 1 ||
    !Number.isSafeInteger(s.hotfix) ||
    s.hotfix < 0 ||
    !string(s.patch, 32) ||
    !/^\d{1,6}(?:\.\d{1,6}){0,3}$/.test(s.patch) ||
    !string(s.updated, 40) ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s.updated) ||
    !Number.isFinite(Date.parse(s.updated)) ||
    !string(s.indexHash, 64) ||
    !/^[a-f0-9]{16,64}$/.test(s.indexHash) ||
    !string(p.sha256, 64) ||
    !/^[a-f0-9]{64}$/.test(p.sha256) ||
    p.file !== `passives-${p.sha256}.json` ||
    !Number.isSafeInteger(p.bytes) ||
    p.bytes < 1 ||
    p.bytes > LIMIT ||
    compare(s, baseline) < 0
  )
    throw Error('Unsupported Wiki snapshot manifest');
  return m;
}

function verifyPayload(bytes, manifest) {
  if (bytes.length !== manifest.payload.bytes || digest(bytes) !== manifest.payload.sha256)
    throw Error('Wrong Wiki snapshot byte size or digest');
  const data = JSON.parse(bytes.toString('utf8'));
  const source = manifest.source;
  if (
    data?.schema !== 1 ||
    !data.source ||
    !['build', 'hotfix', 'patch', 'updated', 'indexHash'].every(
      (k) => own(data.source, k) && data.source[k] === source[k],
    ) ||
    !data.passives ||
    typeof data.passives !== 'object' ||
    Array.isArray(data.passives) ||
    !Object.keys(data.passives).length ||
    !Array.isArray(data.nodes) ||
    !data.nodes.length
  )
    throw Error('Invalid Wiki snapshot payload');

  for (const [stat, rows] of Object.entries(data.passives)) {
    if (
      !/^[\w]+$/.test(stat) ||
      stat === '__proto__' ||
      !Array.isArray(rows) ||
      !rows.length ||
      !rows.every(
        (r) =>
          Array.isArray(r) &&
          r.length === 6 &&
          r.slice(0, 3).every((s) => string(s)) &&
          Array.isArray(r[3]) &&
          r[3].every((s) => string(s)) &&
          Number.isFinite(r[4]) &&
          Number.isSafeInteger(r[5]) &&
          r[5] > 0,
      )
    )
      throw Error('Invalid Wiki passive rows');
  }
  const ids = new Set();
  for (const n of data.nodes) {
    if (
      !n ||
      !string(n.id, 128) ||
      !/^[\w-]+$/.test(n.id) ||
      ids.has(n.id) ||
      !string(n.name) ||
      !n.name ||
      !string(n.region) ||
      !['Attribute', 'Choice', 'Keystone', 'Notable', 'Small', 'Socket'].includes(n.kind) ||
      (own(n, 'text') && !string(n.text, 16384)) ||
      (own(n, 'price') && !string(n.price, 16384)) ||
      (own(n, 'mods') &&
        (!Array.isArray(n.mods) ||
          !n.mods.every(
            (r) =>
              Array.isArray(r) &&
              r.length === 4 &&
              r.slice(0, 3).every((s) => string(s)) &&
              Number.isFinite(r[3]),
          )))
    )
      throw Error('Invalid Wiki passive node');
    ids.add(n.id);
  }
  return data;
}

async function download(fetcher, url, max, signal) {
  const reply = await fetcher(url, { signal, redirect: 'error', credentials: 'omit' });
  if (!reply.ok || !reply.body) throw Error('Wiki snapshot source unavailable');
  const chunks = [];
  let size = 0;
  const reader = reply.body.getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) throw Error('Wiki response too large');
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks);
}

async function cached(file) {
  const fd = await fs.open(file);
  try {
    // Limit the actual per-read allocation, even if a file changes after stat.
    const max = Math.ceil(LIMIT / 3) * 4 + 2 * MANIFEST_LIMIT + 1;
    const buffer = Buffer.alloc(max);
    const { bytesRead } = await fd.read(buffer, 0, max, 0);
    if (bytesRead >= max) throw Error('Cache too large');
    const entry = JSON.parse(buffer.subarray(0, bytesRead).toString('utf8'));
    const manifest = parseManifest(Buffer.from(JSON.stringify(entry.manifest)));
    return { manifest, data: verifyPayload(Buffer.from(entry.body, 'base64'), manifest) };
  } finally {
    await fd.close();
  }
}

function createWikiPassiveChannel(origin, file, { fetcher = fetch, timeout = 2500 } = {}) {
  const base = new URL(origin);
  if (
    !base.pathname.endsWith('/') ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    (base.protocol !== 'https:' && !(base.protocol === 'http:' && base.hostname === '127.0.0.1'))
  )
    throw Error('Invalid Wiki snapshot origin');
  let pending;
  async function load() {
    const old = await cached(file).catch(() => null);
    try {
      const signal = AbortSignal.timeout(timeout);
      const m = parseManifest(
        await download(fetcher, new URL('manifest.json', base), MANIFEST_LIMIT, signal),
      );
      if (old) {
        const d = compare(m.source, old.manifest.source);
        if (d < 0 || (d === 0 && m.payload.sha256 !== old.manifest.payload.sha256))
          return { ...old.data, cached: true };
        if (d === 0) return { ...old.data, cached: false };
      }
      const bytes = await download(fetcher, new URL(m.payload.file, base), m.payload.bytes, signal);
      const data = verifyPayload(bytes, m);
      const temp = join(dirname(file), `.wiki-${randomUUID()}.tmp`);
      try {
        await fs.writeFile(temp, JSON.stringify({ manifest: m, body: bytes.toString('base64') }), {
          flag: 'wx',
        });
        await fs.rename(temp, file);
      } catch {
        // A read-only profile can still use the validated network response.
      } finally {
        await fs.rm(temp, { force: true }).catch(() => {});
      }
      return { ...data, cached: false };
    } catch {
      return old ? { ...old.data, cached: true } : null;
    }
  }
  return () =>
    (pending ??= load().finally(() => {
      pending = undefined;
    }));
}

module.exports = { createWikiPassiveChannel };
