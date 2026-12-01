# oath.tools — Broken Oath Trade Overlay

An independent Windows companion for **Broken Oath**. Price gear, explore the market and build ladder, simulate crafts, and track your farm in game.

**[Download for Windows x64](https://github.com/KhassGit/oath.tools/releases/latest/download/oath.tools-Setup.exe)** · [Portable ZIP and checksums](https://github.com/KhassGit/oath.tools/releases/latest) · [VirusTotal scan results](https://github.com/KhassGit/oath.tools/releases/latest#virustotal) · [Report a bug](https://github.com/KhassGit/oath.tools/issues)

<!-- vt:start -->
**VirusTotal · v1.4.104**

- **oath.tools-Setup.exe** · 0 malicious · 0 suspicious · 64 engines returned a verdict · [Full report](https://www.virustotal.com/gui/file/99e141ae1c2fdde70ccdf3b9d405310b2dc857997df7317413e884f89f3ec13a)
- **oath.tools-Windows-x64.zip** · 0 malicious · 0 suspicious · 62 engines returned a verdict · [Full report](https://www.virustotal.com/gui/file/9d2b6a396280642744af7646d628e0e9c42d86b8fc3b0e5a8faf785b17a6cd22)
<!-- vt:end -->

![Broken Oath Tools showing a price check, market prices and the farm HUD](docs/showcase/broken-oath-tools.png)

**Price a drop.** Hover an item and press **Ctrl+D**. Compare asking prices for the same base or unique, then narrow the listings by modifier and tier.

**Track a run.** Press **Ctrl+Shift+H** to see your personal currency pickups and hourly rate while you play. In co-op, the HUD tracks your character. Trade proceeds stay separate from map income.

[Support oath.tools on Patreon](https://www.patreon.com/c/oathtools) · Optional contributions help maintain tooltip recognition and market data through game updates.

Open **Home → GitHub** for source and issues, or **Home → Support development** for the project Patreon.

Price check shares the dashboard navigation. Compact windows show icons with tooltips. [Wide price-check header](docs/price-check-navigation.png).

## Quick start

1. Run the installer and open Broken Oath. Item recognition requires English game tooltips and the English Windows OCR language pack. If the first read cannot identify the item, Ctrl+D automatically retries the same capture at up to 2× magnification. [Reduced-size rune replay](docs/zoom-retry.png). Compact idol tooltips can be matched to the full market modifier, including the [maximum Skeleton Warriors prefix](docs/idol-skeleton-check.png). For unique equipment, an exact base can confirm a title with a one-character OCR error, or an exact title can confirm a damaged base. [Packaged example](docs/stormglass-check.png). Price check also reads the centered headers on [unique Dwarven Runes](docs/grave-rot-check.png).
2. Hover an item and press **Ctrl+D** to see asking prices. Select a modifier to narrow the listings immediately.
3. Press **Ctrl+Shift+F** to start a fresh search or **Ctrl+Shift+D** to reopen the overlay. **Esc** hides the compact price check. Change the shortcuts and interface language in **Settings**.

Search modifiers directly from the Modifiers panel. Picking a stat adds a required AND rule with editable bounds. The experimental in-game market action is hidden.

Price check and ladder valuations use posted currency exchange offers from the current market snapshot.

Home displays the local date, raw Gloomsilver when a session cannot be converted, and the Rivenstone purchase ask or indicative market rate. Compact Grand Idols support wrapped trap-cap modifiers.

Click the tray icon or the price-check title to open Home. Selected controls use a mint underline, keyboard focus uses an outline, and craft actions share a filled button. View session farm income and the current Rivenstone purchase quote, then jump to search, crafting, boss drops, ladder or HUD settings. [Dashboard](docs/dashboard.png).

Market → Personal stats tracks pouch changes, cumulative Rivenstone income and income per hour using current market quotes. Switch between map pickups and all wallet movements. Use **Ctrl+Shift+H** in game or open the **HUD** tab to toggle a translucent click-through HUD with per-currency visibility, monitor, corner, opacity and scale controls. Hold the middle mouse button on the HUD and drag to save its position. A highlighted Rivenstone row below the charts shows the cheapest posted Gloomsilver ask per Rivenstone. Without a seller, silver stays unpriced in the Rivenstone estimate. The primary chart shows total priced income in Rivenstone. The same card identifies silver per hour as included in the estimate or outside it. A partial estimate covers only currencies with a quote. When the total cannot be priced, it shows raw silver pickups and their graph. Gold retains its own pickup chart. Reset the HUD counters to begin a new farm interval while keeping session history. Look for the kite shield beside Off hand and the illustrated icons for each drop source. Browse the third sidebar group, **Market → Drops & mechanics**, for boss drops, The Core, Ancient Catacombs, Gnome Realms, Tundra Desert, Oathborn and world drops. Filter by boss or zone. Showing the HUD raises it above the game while keeping keyboard focus in Broken Oath. New profiles place the HUD on the left below the party list. Existing profiles can select **Left, below party** in HUD settings. HUD settings include desktop notifications for new Rivenstone packs affordable with the saved Gloomsilver balance. Market snapshots are checked about every five minutes. Exact unique drops with a comparable floor of at least five Rivenstone and two sellers receive a highlighted market estimate. The HUD shows the latest named item pickup, including revealed uniques, pet-collected runes and red shards. Gloomsilver and Rivenstone pickups can also be confirmed by increases in the active saved wallet between map snapshots. In co-op the tracker reconciles personal currency drops from the host with local pouch increases during the Rift and deducts pickups already counted. The map rate uses confirmed currency pickups divided by time spent in Rifts. The HUD tab shows the available shortcut, which you can change in Settings. History and HUD settings stay in your application profile across updates. [Personal stats](docs/personal-stats.png). Ctrl+D shows a history sparkline beneath the first offer. [Price history](docs/compact-history.png).

## Player guides

| Guide | What you can do |
| --- | --- |
| [Price check and item search](docs/item-search.md) | Recognize wrapped names and bases from the hovered tooltip, identify Primal variants in price checks and individual listings, compare wrapped red Riven T0 rolls on hybrid bases, attack-damage ranges and rune rolls, read visible tier badges, filter by tier or open affixes, and save a search. |
| [Crafting library](docs/idol-crafting.md) | Simulate a Restring → Family Infusing → Awakening idol craft with tier odds, configure a donor for a selected unique and estimate crafting outcomes, open crafting recipes from Market currency tooltips, carry a custom item between Forge and Cube recipes, track materials and remaining Forge Potential, or search by recipe name and material. |
| [Market and currencies](docs/market.md) | Find uniques by modifier, check drop sources, inspect listings and compare currency prices and trends. |
| [Ladder and build valuations](docs/ladder.md) | Find builds by skill or gear, sort by Sim DPS and compare equipment with priced listings. |

## Data and compatibility

- Windows 10/11 x64 with English Windows OCR. Screenshots are processed locally. The app discovers game data in Steam libraries. Set `BROKEN_OATH_ITEMS` to your `BrokenOath/Data/Items` directory for a custom installation.
- The market feed is checked about every five minutes. Market opens on a 24-hour view. Open an item for its artwork, median and minimum price history, and listings. The API may cap its snapshot. All prices refer to active asking prices. Ladder equipment is indexed hourly and individual builds are fetched when opened. [Broken Oath public API](https://playbrokenoath.com/api)
- Market cache is stored in `%LOCALAPPDATA%/BrokenOathPricecheck`. The installer bundles common game artwork. Additional catalogue images may be fetched from Broken Oath Builder.

## Contribute

Players and developers are welcome to contribute fixes, translations, recipes and documentation. Start with the [contributor guide](CONTRIBUTING.md) to find the relevant files, locate the scanner and search modules, run desktop tests on a secondary monitor, run checks locally and submit a pull request from your fork.

## Development and credits

[Contributing and building from source](CONTRIBUTING.md) · [Sources and licenses](SOURCES.md) · [MIT license](LICENSE)

All original application code, UI adaptations, documentation and packaging were generated by OpenAI Codex at KhassGit’s direction. The project uses components from Awakened PoE Trade. Game artwork belongs to its respective owners.

The [idol crafting guide](docs/idol-crafting.md) includes whole-chain odds for Restring, Family Infusing and Awakening.
Market tooltips show unique drop weights and known Guardian or chase sources.
Currencies also show the lowest direct gold price per unit when a gold listing is available.

Downloaded updates appear above the item or Market view. Select **Restart now** to install immediately, or exit the app to install later.
Price check highlights T0 in red, T1 in gold and lower tiers in steel. Wrapped magic idol names and coloured numeric rolls are recognized.

Price check flags unresolved tier rows. The Ladder table now shows approximate equipment values in Rivenstones with pricing coverage.
Click Gear value in Ladder to rank the full filtered roster by Rivenstone estimate. Ctrl+D selects the scanned item's equipment type.
Ctrl+D also recognizes a unique when the left edge covers the initial letter of its name and rarity, provided its base confirms the match.
Ctrl+D hides the price-check overlay before capturing the next tooltip.

## License and credits

oath.tools code is available under the [MIT License](LICENSE). Third-party code, fonts, game artwork and data retain their respective licenses and ownership. See [sources and credits](SOURCES.md).
