// Route verified game-art IDs through Electron. The handler supplies bundled
// fallback and keeps the URL small and stable when favorites save it.
import official from './officialGameArt.json' with { type: 'json' };

const supported = new Set(['i_idol_ancestor']);

export function gameArtSrc(src, enabled = globalThis.oath?.gameArtProtocol === true) {
  const id = /^\.\/market-art\/([a-z0-9_]+)\.webp$/.exec(src)?.[1];
  return enabled && supported.has(id) ? 'oath-art://catalog/' + id + '.webp' : src;
}

export function officialItemArt(
  id,
  fallback = '',
  enabled = globalThis.oath?.gameArtProtocol === true,
) {
  return enabled && Object.hasOwn(official.items, id)
    ? 'oath-art://official/' + id + '.webp'
    : fallback;
}

export function socketArtSources(records) {
  return new Map(
    records
      .filter((r) => r.group === 'runes' || r.group === 'jewels')
      .map((r) => [r.id.replace(/^socket-/, ''), r.imageSrc]),
  );
}

// Match the same known Wiki art when a game portrait isn't installed. The scanner
// prefixes rune/jewel IDs with rune_, but the game's own catalog does not.
export function socketItemArt(base, sources) {
  return sources.get(base.replace(/^rune_/, '')) || '';
}
