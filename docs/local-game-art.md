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

This prepares a local cache; the desktop app does not load it yet. The shipped
icons are unchanged. Future renderer work should use one shared resolver across
Wiki, Market, price check, Ladder and HUD, with bundled fallback for unverified
or missing local art. Do not replace app branding or other non-game assets.
