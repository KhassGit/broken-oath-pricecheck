# oath.tools sources and credits

OpenAI Codex wrote the adaptation code, documentation and packaging at KhassGit’s direction. The table credits the upstream components, game data and services used by the project.

| Source | Use |
|---|---|
| [Awakened PoE Trade, pinned revision](https://github.com/SnosMe/awakened-poe-trade/tree/3942f3de78eea4e28bd8b8703720a4d78b5e3a5f) | The overlay adapts **FilterBtnNumeric.vue**, **FilterBtnLogical.vue** and **ItemModifierText.vue**. The [vendored files](desktop/vendor) include the MIT license and upstream revision. |
| [Overlay window](https://github.com/SnosMe/awakened-poe-trade/blob/3942f3de78eea4e28bd8b8703720a4d78b5e3a5f/main/src/windowing/OverlayWindow.ts), [Price check and filters](https://github.com/SnosMe/awakened-poe-trade/tree/3942f3de78eea4e28bd8b8703720a4d78b5e3a5f/renderer/src/web/price-check), [Quick Start](https://snosme.github.io/awakened-poe-trade/quick-start) | Design references for the overlay layout, Ctrl+D shortcut, modifier selection and range controls. REA was used to inspect the installed Awakened Electron package. The release excludes Path of Exile API code. |
| [Broken Oath Public API](https://api.playbrokenoath.com/), [SC Trade market index](https://clqwoilqnxutwsvdlrth.supabase.co/storage/v1/object/public/public-api/v1/market/bt1-sc-trade/index.json) | Public listings, modifiers, asking prices and currencies. Releases fetch market data separately. |
| [Broken Oath / Crater Studios](https://playbrokenoath.com/) | At startup the app reads names, modifiers, number templates and item types from the player’s installed JSON files, including `item_bases`, `uniques`, `affixes`, `affixes_riven95`, `affixes_pen95`, `affixes_vowfx98`, `mythic_lines`, `runes` and `stat_text`. The game and its data belong to their respective owners. |
| [Broken Oath Builder](https://builder.lilshrimper.dev/) | Reference for affix and base names in the early prototype. The public app builds its catalogue from the player’s game files. |
| [Electron](https://github.com/electron/electron), [Chromium](https://www.chromium.org/Home/) | Windows application runtime and rendering engine. Releases include the Electron and Chromium licenses. |
| [Vue](https://github.com/vuejs/core), [vue-i18n](https://github.com/intlify/vue-i18n), [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | Interface components, localization and component styles. |
| [Node.js](https://nodejs.org/), [npm](https://www.npmjs.com/), [Vite](https://vite.dev/), [plugin-vue](https://github.com/vitejs/vite-plugin-vue), [TypeScript](https://www.typescriptlang.org/), [PostCSS](https://postcss.org/) | Build tools. The [lockfile](desktop/package-lock.json) records the resolved versions and transitive dependencies. |
| [Python](https://www.python.org/), [Pillow ImageGrab](https://pillow.readthedocs.io/en/stable/reference/ImageGrab.html), [PyInstaller](https://pyinstaller.org/) | Local game-data processing, image capture for the in-game market search form, and Windows packaging. PyInstaller’s license includes an exception for the applications it bundles. |
| [Windows.Media.Ocr](https://learn.microsoft.com/uwp/api/windows.media.ocr.ocrengine), [RegisterHotKey](https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-registerhotkey), [PowerShell](https://learn.microsoft.com/powershell/) | RegisterHotKey handles the shortcut while the game is active. Ctrl+D reads the hovered item’s clipboard export. The separate in-game market search uses PowerShell and Windows OCR to locate form controls. |
| [Playwright](https://playwright.dev/), [GitHub CLI](https://cli.github.com/), [OpenAI Codex](https://openai.com/codex/) | Interface testing, publishing and development. User-supplied test screenshots were kept private. |

Item portraits come from the [Broken Oath Builder catalogue](https://builder.lilshrimper.dev/). `art.json` maps game IDs to image names. The gold, Ember and Oathsteel icons came from a supplied screenshot of the forge. Broken Oath artwork belongs to its rights holders and is outside the project’s MIT license.

Version 1.1.3 adapted the title bar, item name, button and table row styles from Awakened PoE Trade 3.29.102 (MIT). Its Electron archive supplied the Exo 2 font. See the [font license](desktop/public/font/OFL.txt). Windows packaging uses rcedit to embed the icon.

The Windows installer uses electron-builder and NSIS. The app checks GitHub Releases and installs updates through electron-updater. The Rivenstone image came from a supplied game screenshot.

The 17 material icons come from the Steam installation’s `T_Forge_Mat_*` textures. [retoc v0.1.5](https://github.com/trumank/retoc) read the game container and Pillow decoded the BC7 images.

Market layout reference: https://poe.ninja/poe1/economy/ . Additional base icons in desktop/public/items are reduced copies of the corresponding Broken Oath Playtest ItemIcons textures.
Market artwork is bundled from Broken Oath ItemIcons. Jewel shapes and colours follow runes.json. Scar and Suture use related in-game Wound sigil art as substitutes.

The ladder uses the class and gem sprite sheets and icon coordinates from [Broken Oath Builder](https://builder.lilshrimper.dev/ladder/). Game artwork belongs to Crater Studios.

The shared ladder index runs the public [Broken Oath Builder simulator](https://builder.lilshrimper.dev/ladder/) in Chromium and uses its character import, skill selection and boss configuration. The simulator runs in the snapshot job only.

The mechanics Codex uses the in-game guide (UI/guide30.json). Item Vow transfer and ordering were cross-checked with the [Broked DB crafting planner](https://broked-db.pages.dev/crafting.html). Its skill-level exception differs from the in-game tooltip, so the article attributes that rule to the game.

Rift history sigil icons come from Broken Oath UI textures named T_Sigil_* and are matched using Data/Rifts/sigils.json. Ordinary sigils use the first texture variant for their family.
