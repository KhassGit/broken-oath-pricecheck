# Game artwork audit: Patch 102

## What was checked

- 1,012 packaged raster, SVG and ICO files; none corrupt, zero-byte, or
  completely transparent. The seven frames of the app icon are visible.
- The 97 local item overrides and 804 catalog artwork files match their
  packaged manifests. All 112 addressed cells in the shared skill sheet
  contain visible pixels; eight unused padding cells are deliberately empty.
- Static image URLs, active IDs and picture choices were checked separately.
  A file existing does not prove that the correct screen selects it.
- Broken Oath's [public API reference](https://playbrokenoath.com/api) and
  [current icon index](https://api.playbrokenoath.com/v1/game-data/icons.json)
  cover 4,059 entries across 16 categories in this build. Categories overlap.
  Forty-eight rune jewels are explicitly null; the rest map to an icon key.
  A mapped key does not itself verify the remote image or its appearance in play.

## Fixed without importing new game images

- These runes had a bundled Wiki glyph but showed the app logo on other item
  surfaces: Ar, Bjarkan, Fe, Hagal, Isa, Kaun, Logr, Naud, Reid, Sol, Thurs,
  Tyr, Ur and Yr. Item cards now use the same exact-ID glyph when their
  own texture is not bundled.
- The same item renderer now accepts the stable IDs of all 48 rune jewels
  and reuses their existing Wiki visuals. These are not new official icons.
- Artwork slots use a neutral placeholder instead of a broken image, app
  logo, or unrelated currency icon. The artwork rule does not fill layout
  placeholders for genuinely empty gear slots.

## Official portraits and remaining source gaps

- Rupture Sigil is the one item base without a bundled picture mapping.
  The tool can now cache its verified official image.
- Seventeen uniques fall back to their base instead of dedicated unique
  art; five of those have no dedicated game Art key in the checked install.
- Seven bundled Ash/non-Ash pairs were identical, but their native variants
  have different pixels: Ember Cleaver, Gloomreaver, Oathsplitter, Dreadmaul,
  Oathbound Missal, Runewright Compendium and Ember Codex. The official
  images for the Ash variants are now cached by exact build and content hash;
  no game artwork binaries were added to the repository. The separate
  Long Watch / plate helm duplicate also exists in the source game and is intentional.
- Only Ancestor Idol has direct screenshot confirmation of the new Face3
  inventory variant. Other Face3 candidates remain unverified for display.
  The official build-102 Ancestor Idol image still shows the old design,
  so it cannot substitute for the confirmed local Face3 art.

Do not infer a game's displayed variant merely from a matching filename, an
API mapping, or the presence of a new texture. Preserve the existing fallback
where identity is uncertain and retest after the next game's patch.
