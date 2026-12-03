const { promisify } = require('node:util');
const gzip = promisify(require('node:zlib').gzip);

const maxUpload = 4 * 1024 * 1024;
const maxDecoded = 24 * 1024 * 1024;

// Each part is a complete gzip member. Joining the members in order decodes to
// the original UTF-8 bytes, including characters split across a part boundary.
async function* historyParts(bytes) {
  if (bytes.length <= maxDecoded) {
    const member = await gzip(bytes);
    if (member.length <= maxUpload) {
      yield member;
      return;
    }
  }
  // Leave room for deflate overhead even when the input barely compresses.
  const partSize = maxUpload - 65536;
  for (let offset = 0; offset < bytes.length; offset += partSize) {
    yield await gzip(bytes.subarray(offset, offset + partSize));
  }
}

module.exports = { historyParts };
