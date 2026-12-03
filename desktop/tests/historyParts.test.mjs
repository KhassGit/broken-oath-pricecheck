import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import transport from '../personal/historyParts.cjs';

for (const [label, create, multipart] of [
  ['small snapshot', () => Buffer.from('{"sessions":[]}'), false],
  ['decoded limit', () => Buffer.from('界'.repeat(9 * 1024 * 1024)), true],
  ['compressed limit', () => randomBytes(5 * 1024 * 1024), true],
]) {
  test('history upload preserves every byte at the ' + label, async () => {
    const bytes = create();
    const parts = [];
    for await (const part of transport.historyParts(bytes)) {
      assert.ok(part.length <= 4 * 1024 * 1024);
      assert.ok(gunzipSync(part).length <= 24 * 1024 * 1024);
      parts.push(part);
    }
    assert.equal(parts.length > 1, multipart);
    assert.deepEqual(gunzipSync(Buffer.concat(parts)), bytes);
  });
}
