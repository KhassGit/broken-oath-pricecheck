import test from 'node:test';
import assert from 'node:assert/strict';
import { PATCH_FEED_MAX_BYTES, parsePatchFeed } from '../guides/patchFeedContract.mjs';
import {
  createPatchFeed,
  findPatchArticle,
  mergePatchFeed,
  patchFeedEndpoint,
} from '../guides/patchFeedClient.mjs';

const config = { origin: 'https://feed.test', url: 'https://feed.test/patches.json' };
const card = { term: 'Winter Orb', aspect: 'Limit', before: '1', after: '2', kind: 'buff' };
const base = {
  id: 'patch-103',
  patch: 103,
  hotfix: 0,
  title: 'Patch 103',
  summary: 'Fixture only.',
  sections: [['Buffs', ['Winter Orb > 1.']]],
  provenance: { source: 'in-game-guide', build: 'Patch 103' },
  comparisons: [card],
  fileComparison: {
    from: 'Patch 102 Hotfix 2',
    to: 'Patch 103',
    note: 'No separate file snapshot.',
    missingBaseline: true,
    rows: [],
  },
};
const input = (revision = 1, patches = [base], generatedAt = '2026-12-05T12:00:00Z') => ({
  schemaVersion: 1,
  revision,
  generatedAt,
  patches,
});
const response = (body, options = {}) => {
  const r = new Response(
    typeof body === 'object' && !(body instanceof ReadableStream) ? JSON.stringify(body) : body,
    {
      status: options.status || 200,
      headers: { 'content-type': options.type || 'application/json', ...options.headers },
    },
  );
  Object.defineProperty(r, 'url', { value: options.url || config.url });
  if (options.redirected) Object.defineProperty(r, 'redirected', { value: true });
  return r;
};
const storage = () => {
  const db = new Map();
  return { getItem: (key) => db.get(key), setItem: (key, value) => db.set(key, value) };
};
const flush = () => new Promise((resolve) => setImmediate(resolve));

test('publisher/client share a strict, plain-text versioned source contract', () => {
  const valid = parsePatchFeed(input());
  assert.equal(valid.generatedAt, '2026-12-05T12:00:00.000Z');
  assert.equal(valid.patches[0].comparisons[0].term, 'Winter Orb');
  assert.deepEqual(parsePatchFeed(JSON.stringify(valid)), valid);
  for (const payload of [
    input(0),
    { ...input(), schemaVersion: 2 },
    input(1, [base], '2026-02-31T12:00:00Z'),
    input(1, [base, base]),
    input(1, [{ ...base, id: 'patch' }]),
    input(1, [{ ...base, summary: '<script>run()</script>' }]),
    input(1, [{ ...base, title: 'https://untrusted.test/patch' }]),
    input(1, [{ ...base, imageSrc: './tray.png' }]),
    input(1, [{ ...base, status: 'draft' }]),
    input(1, [{ ...base, provenance: { ...base.provenance, source: 'unverified' } }]),
    input(1, [
      { ...base, comparisons: [{ ...card, article: { category: 'gems', id: 'winter_orb' } }] },
    ]),
    input(1, [
      { ...base, fileComparison: { ...base.fileComparison, missingBaseline: true, rows: [card] } },
    ]),
    input(1, [
      { ...base, fileComparison: { ...base.fileComparison, to: base.fileComparison.from } },
    ]),
    '€'.repeat(PATCH_FEED_MAX_BYTES / 2 + 1),
  ])
    assert.throws(() => parsePatchFeed(payload), TypeError);
});

test('feed deduplicates archived patch identity and retains released bookmark routes', () => {
  const archived = { category: 'patchNotes', id: 'patch', patch: 102, hotfix: 0 };
  const onlyBundled = { category: 'patchNotes', id: 'patch-102-hotfix-1', patch: 102, hotfix: 1 };
  const previous = [archived, onlyBundled];
  assert.strictEqual(mergePatchFeed(previous, null), previous);
  const updated = { ...base, id: 'patch-102', patch: 102, title: 'Patched archive' };
  const merged = mergePatchFeed(previous, parsePatchFeed(input(3, [base, updated])));
  assert.deepEqual(
    merged.map((x) => x.id),
    ['patch', 'patch-102-hotfix-1', 'patch-103'],
  );
  assert.equal(
    findPatchArticle(merged, { id: 'patch-102', category: 'patchNotes' }).title,
    'Patched archive',
  );
  assert.equal(findPatchArticle(merged, { id: 'patch', category: 'codex' }).id, 'patch');
  assert.equal(findPatchArticle(merged, { id: 'patch-103', category: 'codex' }), undefined);
  assert.equal(archived.title, undefined, 'never mutate bundled page or a selected article');
});

test('only an exact configured HTTPS URL can be queried; disabled selection makes no request', async () => {
  for (const url of [
    'http://feed.test/patches.json',
    'https://other.test/patches.json',
    'https://guest:pass@feed.test/patches.json',
    'https://feed.test/patches.json?private=1',
    'https://feed.test/patches.json#x',
  ])
    assert.equal(patchFeedEndpoint({ ...config, url }), null);
  assert.equal(patchFeedEndpoint(config), config.url);
  let called = 0;
  const loader = createPatchFeed({
    config: { origin: null, url: null },
    fetchImpl: () => called++,
  });
  loader.activate();
  await flush();
  assert.equal(called, 0);
  assert.equal(loader.snapshot(), null);
});

test('no polling while hidden, no duplicate activation, no downgrade or same-revision overwrite', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 10 });
  const replies = [
    response(input(2)),
    response(input(1)),
    response(input(2, [{ ...base, summary: 'Changed at same revision' }])),
    response(input(3, [])),
  ];
  const store = storage(),
    accepted = [],
    requests = [];
  const loader = createPatchFeed({
    config,
    storage: store,
    pollMs: 1000,
    timeoutMs: 100,
    retryMs: 1000,
    retryMaxMs: 1000,
    onChange: (s) => accepted.push(s.revision),
    fetchImpl: async (url, options) => {
      requests.push([url, options]);
      return replies.shift();
    },
  });
  t.after(() => loader.deactivate());
  loader.activate();
  loader.activate();
  await flush();
  assert.deepEqual(accepted, [2]);
  assert.equal(requests[0][1].redirect, 'error');
  assert.equal(requests[0][1].credentials, 'omit');
  assert.equal(requests[0][1].referrerPolicy, 'no-referrer');
  loader.deactivate();
  t.mock.timers.tick(5000);
  await flush();
  assert.equal(requests.length, 1);
  loader.activate();
  await flush();
  assert.equal(requests.length, 2);
  assert.equal(loader.snapshot().revision, 2);
  t.mock.timers.tick(1000);
  await flush();
  assert.equal(loader.snapshot().patches[0].summary, 'Fixture only.');
  t.mock.timers.tick(1000);
  await flush();
  assert.deepEqual(accepted, [2, 3]);
  assert.equal(createPatchFeed({ config, storage: store }).snapshot().revision, 3);
  assert.equal(
    createPatchFeed({
      config: { ...config, url: config.url.replace('patches', 'different') },
      storage: store,
    }).snapshot(),
    null,
  );
});

test('rejects malformed, oversized, HTML and changed-origin bodies without evicting last good data', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 10 });
  const huge = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(PATCH_FEED_MAX_BYTES + 1));
      controller.close();
    },
  });
  const replies = [
    response(input(5)),
    response(input(6), { redirected: true }),
    response(input(6), { url: 'https://unknown.test/patches.json' }),
    response('<html>maintenance</html>', { type: 'text/html' }),
    response(huge),
    response(input(6), { headers: { 'content-length': String(PATCH_FEED_MAX_BYTES + 1) } }),
    response(input(6, [], '2026-12-04T12:00:00Z')),
    response(null, { status: 503 }),
  ];
  const accepted = [];
  const loader = createPatchFeed({
    config,
    pollMs: 1000,
    timeoutMs: 100,
    retryMs: 1000,
    retryMaxMs: 1000,
    onChange: (s) => accepted.push(s.revision),
    fetchImpl: async () => replies.shift(),
  });
  t.after(() => loader.deactivate());
  loader.activate();
  await flush();
  for (let i = 0; i < 7; i++) {
    t.mock.timers.tick(1000);
    await flush();
  }
  assert.deepEqual(accepted, [5]);
  assert.equal(loader.snapshot().patches[0].id, 'patch-103');
  assert.equal(replies.length, 0);
});

test('timeout and deactivation abort a slow request; late success cannot replace active selection', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 10 });
  let reply, signal;
  let accepted = 0;
  const loader = createPatchFeed({
    config,
    pollMs: 1000,
    timeoutMs: 20,
    retryMs: 20,
    onChange: () => accepted++,
    fetchImpl: async (_url, options) => {
      signal = options.signal;
      return new Promise((resolve) => {
        reply = resolve;
      });
    },
  });
  t.after(() => loader.deactivate());
  loader.activate();
  await flush();
  t.mock.timers.tick(20);
  await flush();
  assert.equal(signal.aborted, true);
  reply(response(input(1)));
  await flush();
  assert.equal(accepted, 0);
  t.mock.timers.tick(20);
  await flush();
  assert.equal(signal.aborted, false, 'short retry launched a new request');
  loader.deactivate();
  assert.equal(signal.aborted, true);
  reply(response(input(2)));
  await flush();
  assert.equal(accepted, 0);
});
test('short retries respect a floor on reopen or reconnect and an unchanged success restores normal polling', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 10 });
  const reply = () => response(input(1));
  const pending = [
    () => {
      throw new Error('offline');
    },
    () => {
      throw new Error('still offline');
    },
    reply,
    reply,
    reply,
  ];
  const changed = [];
  let requests = 0;
  const loader = createPatchFeed({
    config,
    pollMs: 1000,
    timeoutMs: 100,
    retryMs: 20,
    retryMaxMs: 60,
    fetchImpl: async () => {
      requests++;
      return pending.shift()();
    },
    onChange: (s) => changed.push(s.revision),
  });
  t.after(() => loader.deactivate());
  loader.activate();
  await flush();
  loader.deactivate();
  loader.activate();
  t.mock.timers.tick(19);
  await flush();
  assert.equal(requests, 1);
  t.mock.timers.tick(1);
  await flush();
  assert.equal(requests, 2);
  loader.networkOnline();
  loader.networkOnline();
  t.mock.timers.tick(19);
  await flush();
  assert.equal(requests, 2);
  t.mock.timers.tick(1);
  await flush();
  assert.equal(requests, 3);
  assert.deepEqual(changed, [1]);
  loader.networkOnline();
  t.mock.timers.tick(999);
  await flush();
  assert.equal(requests, 3);
  t.mock.timers.tick(1);
  await flush();
  assert.equal(requests, 4);
  assert.deepEqual(changed, [1], 'identical unchanged success emits no update');
  loader.networkOnline();
  t.mock.timers.tick(999);
  await flush();
  assert.equal(requests, 4);
  t.mock.timers.tick(1);
  await flush();
  assert.equal(requests, 5);
});

test('hide aborts in-flight work, and reopen retries shortly without overlap', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 10 });
  const signals = [],
    resolvers = [];
  let accepted = 0;
  const loader = createPatchFeed({
    config,
    pollMs: 1000,
    timeoutMs: 100,
    retryMs: 20,
    retryMaxMs: 80,
    fetchImpl: async (_url, options) => {
      signals.push(options.signal);
      return new Promise((resolve) => resolvers.push(resolve));
    },
    onChange: () => accepted++,
  });
  t.after(() => loader.deactivate());
  loader.activate();
  await flush();
  loader.deactivate();
  assert.equal(signals[0].aborted, true);
  loader.activate();
  loader.activate();
  t.mock.timers.tick(19);
  await flush();
  assert.equal(signals.length, 1);
  t.mock.timers.tick(1);
  await flush();
  assert.equal(signals.length, 2);
  resolvers[0](response(input(10)));
  await flush();
  assert.equal(accepted, 0);
  resolvers[1](response(input(2)));
  await flush();
  assert.equal(accepted, 1);
  assert.equal(loader.snapshot().revision, 2);
});
