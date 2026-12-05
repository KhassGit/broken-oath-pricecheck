const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const manifest = require('./officialGameArt.json');

const base = 'https://api.playbrokenoath.com/v1/static/b' + manifest.build + '/icons/128/';
const maxBytes = 32 * 1024;
const pinned = (bytes, entry) =>
  Buffer.isBuffer(bytes) &&
  bytes.length === entry.bytes &&
  bytes.toString('ascii', 0, 4) === 'RIFF' &&
  bytes.toString('ascii', 8, 12) === 'WEBP' &&
  bytes.readUInt32LE(4) === bytes.length - 8 &&
  createHash('sha256').update(bytes).digest('hex') === entry.sha256;

async function readPinned(file, entry) {
  try {
    const stat = await fs.lstat(file);
    if (!stat.isFile() || stat.size !== entry.bytes) return null;
    const fd = await fs.open(file, 'r');
    try {
      const buf = Buffer.alloc(entry.bytes + 1);
      const { bytesRead } = await fd.read(buf);
      const bytes = buf.subarray(0, bytesRead);
      return pinned(bytes, entry) ? bytes : null;
    } finally {
      await fd.close();
    }
  } catch {
    return null;
  }
}

async function fetchPinned(entry, fetcher) {
  const { slug, bytes, sha256 } = entry;
  if (
    !/^[a-z0-9_]+$/.test(slug) ||
    !/^[0-9a-f]{64}$/.test(sha256) ||
    !Number.isInteger(bytes) ||
    bytes < 20 ||
    bytes > maxBytes
  )
    return null;
  const url = base + slug + '.webp';
  let response;
  try {
    response = await fetcher(url, {
      method: 'GET',
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      headers: { Accept: 'image/webp' },
      signal: AbortSignal.timeout(2500),
    });
    const length = response.headers.get('content-length');
    if (
      !response.ok ||
      response.status !== 200 ||
      response.url !== url ||
      response.redirected ||
      response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'image/webp' ||
      (length != null && length !== String(bytes)) ||
      !response.body
    )
      return null;
    const out = Buffer.alloc(bytes);
    let offset = 0;
    for await (const chunk of response.body) {
      if (chunk.length > out.length - offset) return null;
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return offset === bytes && pinned(out, entry) ? out : null;
  } catch {
    return null;
  } finally {
    if (response?.body && !response.body.locked) await response.body.cancel().catch(() => {});
  }
}

async function savePinned(cache, file, bytes) {
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    await fs.mkdir(cache, { recursive: true });
    await fs.writeFile(temp, bytes, { flag: 'wx' });
    await fs.rename(temp, file);
  } catch {
    // The verified in-memory image remains usable even with no writable cache.
  } finally {
    await fs.unlink(temp).catch(() => {});
  }
}

function createOfficialGameArt(cache, fetcher) {
  // Start one fixed batch at app startup. Lookups never trigger a request, so
  // browsing/hovering a particular item does not disclose that selection.
  const entries = Object.entries(manifest.items).map(([id, entry]) => [
    id,
    (async () => {
      const dir = path.join(cache, 'b' + manifest.build);
      const file = path.join(dir, entry.sha256 + '.webp');
      const old = await readPinned(file, entry);
      if (old || !fetcher) return old;
      const image = await fetchPinned(entry, fetcher);
      if (image) await savePinned(dir, file, image);
      return image;
    })(),
  ]);
  const pending = new Map(entries);
  return (id) => pending.get(id) || Promise.resolve(null);
}

module.exports = { createOfficialGameArt, fetchPinned };
