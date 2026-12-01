# oath.tools for Broken Oath

An independent Windows companion for **Broken Oath**. Price gear, explore the market and build ladder, simulate crafts, and track your farm in game.

**[Download for Windows x64](https://github.com/KhassGit/oath.tools/releases/latest/download/oath.tools-Setup.exe)** · [Portable ZIP and checksums](https://github.com/KhassGit/oath.tools/releases/latest) · [VirusTotal scan results](https://github.com/KhassGit/oath.tools/releases/latest#virustotal) · [Report a bug](https://github.com/KhassGit/oath.tools/issues)

<!-- vt:start -->
**VirusTotal · v1.4.106**

- **oath.tools-Setup.exe** · 0 malicious · 0 suspicious · 53 engines returned a verdict · [Full report](https://www.virustotal.com/gui/file/9c72af08e5772d3a5238dfb5ed281e47b6c6427dbf1b6d058b1e53f361af1b8e)
- **oath.tools-Windows-x64.zip** · 0 malicious · 0 suspicious · 63 engines returned a verdict · [Full report](https://www.virustotal.com/gui/file/037ed2768bf7f44c0a85f3ecfdc5543ef9370a15011659192cff9ea8baeedc56)
<!-- vt:end -->

![Broken Oath Tools showing a price check, market prices and the farm HUD](docs/showcase/broken-oath-tools.png)

## Quick start

1. Install oath.tools and launch Broken Oath. Use English game tooltips and the English Windows OCR language pack.
2. Hover an item and press **Ctrl+D**. Select a modifier to narrow the listings. Modifier labels identify Core Touched and Gnome Made implicits, unique item mods, and confirmed Riven tiers. Vow and Crafted labels follow the tooltip. Prefix and suffix labels use different colours. [Modifier labels](docs/modifier-origins.png)
3. Press **Ctrl+Shift+H** for the farm HUD. Click the tray icon for the dashboard.

**Other shortcuts:** **Ctrl+Shift+F** starts a fresh search, **Ctrl+Shift+D** reopens price check, and **Esc** hides it. Customize these in **Settings**.

### Find a price or a drop source

| To check | Open | What to look for |
| --- | --- | --- |
| An item under your cursor | **Ctrl+D** | Comparable listings and a price-history curve under the first offer. |
| A boss or zone | **Market → Drops & mechanics** | Filter by source across bosses, The Core, Ancient Catacombs, Gnome Realms, Tundra Desert, Oathborn and world drops. |
| The cost of a build | **Ladder** | Gear valuations use posted exchange offers from the market snapshot. |

Click the tray icon or the price-check title to open **Home**. It shows the local date, session farm and Rivenstone purchase quote. If conversion is unavailable, you can still see the raw Gloomsilver total. [Dashboard](docs/dashboard.png) · [Price history](docs/compact-history.png)

### Track a farming session

- **Show the HUD.** Press **Ctrl+Shift+H** in game. The overlay passes clicks through. Hold the middle mouse button to move it. Change the shortcut in **Settings**.
- **Read your rate.** Map income uses confirmed currency pickups divided by time spent in Rifts. In co-op, the tracker reconciles your drops with your pouch and removes duplicates. **Market → Personal stats** also lets you inspect all wallet movements. [Personal stats](docs/personal-stats.png)
- **Read the estimate.** The Rivenstone equivalent covers currencies with a market quote. Silver uses the posted cost of buying Rivenstone. Raw currency charts show what you actually picked up.
- **Start a new interval.** Use **Reset HUD stats** beside the session charts. Session history is retained.

### Customize the HUD

| Setting | What it changes |
| --- | --- |
| HUD currencies | Drag currencies between **Available** and **Shown on HUD**. Drag up or down to reorder their charts. Restore defaults to return to Gold, Rivenstone and Gloomsilver. |
| Display and placement | Adjust scale, opacity, monitor and position. The default position is on the left below the party list. |
| Rivenstone alerts | Get notified when a new offer fits your saved Gloomsilver balance. Adjust the alert volume and preview its sound here. Market snapshots are checked about every five minutes. |

The HUD highlights the latest named pickup. An exact unique with a comparable floor of at least five Rivenstone and two sellers gets a market estimate. Your HUD settings and session history persist across updates.

The settings gear shows the installed version, update status and a button to check GitHub from every main view.

## Wiki and crafting

Open **Wiki** for searchable **item bases**, **skill and support gems**, **sigils**, and **drop mechanics**. Look up a weapon to check its requirements, open a skill to inspect its supports, or follow a unique reward from a mechanic to its Market page.

In **Wiki → Map activities**, look up The Wound, Warding Circle or Dwarven Dust Vein. [Map activity cards](docs/wiki-activity-icons.png) use individual icons; open a card for its in-game screenshots. See the [gold chest](docs/wiki-gold-chest.png) recorded by a player. Compare the Vow and Frenzy shrine bonuses in their illustrated entries. The [illustrated Wound guide](docs/wiki-map-activities.png) shows when to deepen the encounter and when to collect its reward.

Open a skill or support gem for SC Trade pair counts and matching Ladder builds. Unique Market cards link to main skills used by wearers. Ladder profiles show Guardian wins, losses and median kill time when measured. Open gems, supports, triggered skills and equipment bases from a [character profile](docs/ladder-character-profile.png) to read their Wiki entries. The profile also shows the allocated passive tree. Forge groups prefixes and suffixes, and the Cube shows ingredients in a four-column tray. [Item base search cards](docs/wiki-base-comparison.png) show damage, defences, requirements and implicit modifiers. Changed stats and extra implicits on Ashen and Core Touched variants are highlighted against the ordinary base. Map activities include a [shrine comparison](docs/wiki-shrines.png) and encounters such as the Ancient Obelisk, Cursed Hoard and Dark Wager. The Wiki sidebar groups entries under Items & skills, Maps & encounters, and Crafting. It includes a bestiary, defence layers and searchable flask modifier pools by vessel and source.

## Player guides

| Guide | What you can do |
| --- | --- |
| [Price check and item search](docs/item-search.md) | Compare Primal variants, filter by roll and tier, and review unreadable modifiers. |
| [Crafting library](docs/idol-crafting.md) | Choose a base, follow a Forge or Cube recipe, and track odds, materials and Forge Potential. |
| [Market and currencies](docs/market.md) | Look up boss drops, exchange offers and 24-hour price history. |
| [Ladder and build valuations](docs/ladder.md) | Filter builds by skill and sort the roster by estimated gear value. |

<details>
<summary>How tooltip recognition works</summary>

Price check hides its window before capture and retries an unreadable tooltip at up to 2× magnification. Visible tier badges take priority over roll estimates. OCR also tolerates extra spaces inside modifier words on gear, idols and Dwarven runes. Check flagged rows before searching. [Idol tooltip example](docs/idol-word-recognition.png)

[Zoomed rune](docs/zoom-retry.png) · [Wrapped idol modifier](docs/idol-skeleton-check.png) · [Unique identification](docs/stormglass-check.png)

</details>

## Data and compatibility

- Windows 10/11 x64 with English Windows OCR. Screenshots are processed locally. The app discovers game data in Steam libraries. Set `BROKEN_OATH_ITEMS` to your `BrokenOath/Data/Items` directory for a custom installation.
- The market feed is checked about every five minutes. Market opens on a 24-hour view. Open an item for its artwork, median and minimum price history, and listings. The API may cap its snapshot. All prices refer to active asking prices. Ladder equipment is indexed hourly and individual builds are fetched when opened. [Broken Oath public API](https://api.playbrokenoath.com/)
- Market cache is stored in `%LOCALAPPDATA%/BrokenOathPricecheck`. The installer bundles common game artwork. Additional catalogue images may be fetched from Broken Oath Builder.

## Contribute

Adding a mechanic or documenting a game patch? See [Wiki contributions and version history](CONTRIBUTING.md#contributing-to-the-wiki).

Players and developers are welcome to contribute fixes, translations, recipes and documentation. Start with the [contributor guide](CONTRIBUTING.md) to find the relevant files, locate the scanner and search modules, run desktop tests on a secondary monitor, run checks locally and submit a pull request from your fork.

All original application code, UI adaptations, documentation and packaging were generated by OpenAI Codex at KhassGit’s direction. The project uses components from Awakened PoE Trade. Game artwork belongs to its respective owners.

## License and credits

oath.tools code is available under the [MIT License](LICENSE). Third-party code, fonts, game artwork and data retain their respective licenses and ownership. See [sources and credits](SOURCES.md).

The [compact price check](docs/market-style-price-check.png) shows the unit price, seller and a smooth history chart with the lowest asking price or median, timestamps and period change. Base filters expand on demand. Modifiers and listings share one scroll area.
