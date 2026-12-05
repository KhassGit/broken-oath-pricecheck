# Local game-art refresh

oath.tools currently ships a static art catalogue. A game update may keep the
same item ID and original Unreal texture while adding a different texture that
the game now displays. That happened for Ancestor Idol in Steam build 27148559:
its old base texture is unchanged from Playtest build 27067529, and the live
inventory uses the variant under ItemIcons/Face3.

The optional local refresh reads Steam's installed build, inventories cooked UI
assets with retoc v0.1.5, and exports only exact artwork mappings verified against
the game. The cache includes the build and archive fingerprint, content hashes
for the output, and a sorted UI index to compare after the next patch. Steam need
not be running. Never commit or distribute the cache or the extracted artwork.

Windows example (use the Steam library that actually holds the game):

    $steam = 'C:\Program Files (x86)\Steam\steamapps'
    python scripts/local_game_art.py --retoc 'C:\Tools\retoc.exe' --game "$steam\common\Broken Oath" --manifest "$steam\appmanifest_5452900.acf"

Use your own separately installed retoc and Python with Pillow. retoc may need
the game-version-compatible Oodle decompressor locally; neither is downloaded
or bundled by this script. Output goes to %LOCALAPPDATA%/oath.tools/game-art.
No network or game-process interaction occurs. The script refuses incomplete
or changing Steam installations and unsupported texture formats. Do not select
variants solely by their filename or scrape another catalogue's artwork.

The desktop app reads the prepared cache when it displays a supported icon. It checks the current Steam build and the local archive before using the replacement. Market, the price-check overlay, Wiki item pages and the Idol simulator use the same picture. A missing, old or invalid cache leaves the original bundled icon in place. Rerun the optional refresh after a game update and reopen the relevant view. This does not change app branding or other non-game assets.

For other game-art categories, verify the in-game variant, then add its exact asset mapping and route its existing image source through gameArtSrc. Sprite sheets, currency and special HUD art still require their own verified mappings.

To refresh automatically **while this tool is running**, add `--watch` to the
same command. It checks Steam every 30 seconds, waits for two identical
completed observations, and attempts one refresh per local archive revision.
No background service or startup entry is installed. Ctrl+C stops it.
If a texture variant cannot be verified, the bundled fallback remains;
update the reviewed mapping or restart the watcher after correcting a local
dependency. The watcher does not make unsupported art categories available.

## Pinned official art for specific items

Build 102's public API provides distinct official WebP portraits for seven Ash
weapons that previously reused their corresponding normal icon, plus Rupture
Sigil. The app fetches this fixed set at startup when its verified cache is empty,
regardless of what you hover or open. The requests send no account cookies,
item-selection data or referrer. Exact static-build paths, byte lengths and
checksums guard the cache. With no connection or a failed check, the tool uses the
approved bundled fallback; an existing verified download still works offline.

The same CDN publishes the old Ancestor Idol image under build 102. For this
item, the app continues to prefer the separately verified local Face3 texture.
