// Route verified game-art IDs through Electron. The handler supplies bundled
// fallback and keeps the URL small and stable when favorites save it.
const supported = new Set(['i_idol_ancestor']);

export function gameArtSrc(src, enabled = globalThis.oath?.gameArtProtocol === true) {
  const id = /^\.\/market-art\/([a-z0-9_]+)\.webp$/.exec(src)?.[1];
  return enabled && supported.has(id) ? 'oath-art://catalog/' + id + '.webp' : src;
}
