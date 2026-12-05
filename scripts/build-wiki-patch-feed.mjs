import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { PATCH_FEED_MAX_BYTES, parsePatchFeed } from '../desktop/guides/patchFeedContract.mjs';

export const feedName = 'patch-notes-v1.json';
export const headers = '/' + feedName + '\n' +
  '  Cache-Control: public, max-age=300\n' +
  '  Access-Control-Allow-Origin: *\n' +
  '  X-Content-Type-Options: nosniff\n' +
  '  X-Robots-Tag: noindex\n';

async function readFeed(path) {
  const size = (await stat(path)).size;
  if (size > PATCH_FEED_MAX_BYTES) throw new Error('Patch feed exceeds its byte limit');
  const bytes = await readFile(path);
  if (bytes.length > PATCH_FEED_MAX_BYTES) throw new Error('Patch feed exceeds its byte limit');
  return parsePatchFeed(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

export async function buildPatchFeed(source, output, previous) {
  const current = await readFeed(source);
  if (previous) {
    const last = await readFeed(previous);
    if (JSON.stringify(current.patches) === JSON.stringify(last.patches)) {
      if (current.revision !== last.revision || current.generatedAt !== last.generatedAt) {
        throw new Error('Do not bump the feed when its content is unchanged');
      }
    } else {
      if (current.revision <= last.revision || Date.parse(current.generatedAt) <= Date.parse(last.generatedAt)) {
        throw new Error('Changed feeds, including rollbacks, need a newer revision and timestamp');
      }
    }
  }
  const bytes = Buffer.from(JSON.stringify(current) + '\n');
  if (bytes.length > PATCH_FEED_MAX_BYTES) throw new Error('Patch feed exceeds its byte limit');
  await mkdir(output, { recursive: true });
  if ((await readdir(output)).length > 0) throw new Error('Use an empty staging directory; deploy no unrelated files');
  await writeFile(join(output, feedName), bytes, { flag: 'wx' });
  await writeFile(join(output, '_headers'), headers, { flag: 'wx' });
  await writeFile(join(output, '404.html'), '<!doctype html><meta charset="utf-8"><title>Not found</title>Not found\n', { flag: 'wx' });
  return { revision: current.revision, patches: current.patches.length, bytes: bytes.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values } = parseArgs({ options: {
      source: { type: 'string' },
      out: { type: 'string' },
      previous: { type: 'string' },
    } });
    if (!values.source || !values.out) throw new Error('Pass --source and --out (and --previous for an existing feed)');
    const result = await buildPatchFeed(values.source, values.out, values.previous);
    console.log(`Validated static patch feed: revision ${result.revision}, ${result.patches} entries, ${result.bytes} bytes`);
  } catch {
    // Do not leak raw invalid content (for example an accidental private export) into CI.
    console.error('Patch feed staging failed; check the schema, revision, inputs and output directory.');
    process.exitCode = 1;
  }
}