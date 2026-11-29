# Oath Pricecheck — Broken Oath Trade Overlay

An open-source Windows trade overlay for **Broken Oath**. Hover an item and press **Ctrl+D** to check its price, or press **Ctrl+Shift+F** to search active SC Trade listings by modifier. Browse market price history and inspect equipment from ladder builds.

**[Download for Windows x64](https://github.com/KhassGit/broken-oath-pricecheck/releases/latest/download/OathPricecheck-Setup.exe)** · [Releases and checksums](https://github.com/KhassGit/broken-oath-pricecheck/releases) · [Report an issue](https://github.com/KhassGit/broken-oath-pricecheck/issues)

![Price checking a rare Phantom Circlet](docs/overlay.png)

## Getting started

Run the installer, then hover an English item tooltip in Broken Oath and press **Ctrl+D**. Select modifiers or adjust their ranges to update the results immediately. Click the game or press **Esc** to hide the overlay. Press **Ctrl+Shift+D** to reopen the window. Press **Ctrl+Shift+F** for a fresh **Item search** from anywhere, including when the overlay is hidden. Under **Settings → Shortcuts**, click an action and press Ctrl, Alt or Shift together with a letter, digit or function key. Market and Ladder shortcuts are optional. The settings menu also links to GitHub. Under **Open affixes**, set minimum free slots for total affixes, prefixes or suffixes. Collapse the panel or stat groups to keep listings in view. The app checks GitHub Releases for updates. Choose English, Russian, Simplified Chinese or Korean in Settings. Your language is saved in your application profile across updates.

![Shortcut and language settings](docs/shortcuts.png)

## Price check

Rare and magic items initially match the same base across rarities. Unique items match the specific variant, including Primal. Use the base toggle, rarity, item level and affix ranges to refine a search. Expand **Open affixes** to find crafting candidates with spare prefixes or suffixes. Base implicits appear separately from rolled modifiers. Stack prices are shown per unit. Use the fixed Modifiers and Listings shortcuts to jump between filters and offers. Reset filters clears the active search constraints. The median is labelled with its currency and the number of available observations; a trend line appears once there are multiple points.

## Market

Open **Market** from the title bar. Browse by category, search by name and compare the median asking price with the lowest offer. The count beneath the minimum includes listings within 10% of that price. Gloomsilver and Rivenstone appear side by side at 60:1. Low-confidence prices are visible by default.

![Market categories and prices](docs/market.png)

Hover an item for a sample listing, then move onto the tooltip to scroll. Click the item to browse all matching listings in the current snapshot. Each listing has its own price, seller, stack size and item level. Hover a listing to inspect its exact rolls and affix tiers. A daily median series supports 7- and 30-day trends as observations accumulate. [Shared market history](https://github.com/KhassGit/broken-oath-pricecheck/tree/market-history)

![A unique item preview](docs/market-item.png)

![Individual listings and rolled modifiers](docs/market-lots.png)

## Ladder

Open **Ladder** to explore public SC Trade characters. Select a hero to inspect equipment, linked skills, gem levels, passives and ascendancy. **Open in Builder** opens the character planner in your browser with that hero's gear, skills and tree loaded. From a unique item's market listings, choose **Who wears it** to see matching heroes and their main skills.

![Ladder character with item and build valuations](docs/ladder-profile.png)

Gear estimates use the median asking price of listings denominated in Gloomsilver or Rivenstone. Uniques match by base and exact variant. Other items require the same base, rarity and affix IDs, with at most one tier of difference where known. Individual rolls, socketed runes and crafting costs are not priced separately. The total includes priced pieces only. Coverage and comparable listing counts show how much evidence is available.

Expand any equipment slot to see up to twelve comparable listings, including partial matches. Open an offer to compare the hero’s rolled modifier (left) with the listing’s roll (right). Offers are ranked by variant, shared affixes and similar tiers. Prices retain the seller’s original currency. The profile shows a strict subtotal and a second total including estimates. Each remaining piece uses the median of all equally close priced offers on its base and rarity. Base-only comparisons are labelled separately. Pieces without a convertible offer remain unpriced. If a unique lacks a strict live price, a dated median for the same unique variant from the last 30 UTC days takes priority over partial comparisons. Historical estimates count only toward the inclusive total. Right-click the tray icon and choose **Ladder** to open the rankings directly.

![Comparing a ladder item with partially matching offers](docs/gear-comparables.png)

Open **Item search** from the market or tray to browse active listings without scanning an item. Combine stat groups using AND, NOT, IF, COUNT or WEIGHTED SUM. Type into a group to see matches immediately, separated by prefix, suffix, unique and mythic. Select a match to update listings. **Find in game** checks for the English Sales Board Buy form, clears the previous search, fills the name or base, supported rarity and comma-separated modifier terms, then clicks Search. When a condition cannot be expressed exactly, review the translated query first. Advanced groups and affix types remain overlay conditions. The modifier picker uses in-game effect descriptions, including item-specific Oaths. Roll values in item descriptions use compact decimals.

![Live modifier search grouped by source](docs/stat-groups.png)

![Reviewing conditions that remain local before searching the in-game board](docs/game-search.png)

Hover over currency icons to see their names. Drag the overlay by its title or league label. Open Ladder directly from the price-check title bar. Gloomsilver and Rivenstone offers show a per-unit equivalent at 60:1 in price checks, listings and equipment comparisons. The compact price summary highlights the lowest offer. The price check uses the available monitor height to show more modifiers. Listings scroll independently below the filters, keeping the first offers visible. In the price check, **Search base** can target a different base or **Any base** while retaining the selected modifiers, ranges and crafting filters.

The native ladder includes clickable league meta, filters for class, main skill, used gem, unique and base, and sorting by rank, Rupture, level or measured Guardian DPS.

Click **Sim DPS** to sort the full filtered ladder before pagination. This hourly estimate runs Broken Oath Builder’s boss simulation at the hero’s Rupture level. Hover for the unrounded display value and simulated skill. Unavailable estimates appear as a dash at the bottom. Character skill cards show gem levels, linked supports and triggered skills with Builder artwork and names.

![Character skills and linked supports](docs/ladder-skills.png)

![Ladder meta and filters](docs/ladder-meta.png)

**Market → Currencies** shows the best buy and sell offers in Gloomsilver, with listing and seller counts. The basket estimate compares stackable goods priced in both currencies by at least three sellers on each side. It takes the median per seller, then the median across sellers and finally across goods. These are asking prices. Ctrl+D prices and listing order use **1 Rivenstone = 60 Gloomsilver**. The statistical market estimate appears alongside the fixed conversion. The currency table shows how many listings ask for each currency and can reveal currencies without quotes. A two-sided spread needs two sellers on each side and a spread no wider than 2×. Otherwise the app uses at least three comparable goods, then the median of at least three sellers on one side. Unrated currencies retain their native prices. Historical aggregates and ladder valuation totals still use their original 60:1 convention.

![Currency exchange offers and basket estimates](docs/currencies.png)

## Contributing

Bug reports, translations, documentation and code contributions are welcome. [Open an issue](https://github.com/KhassGit/broken-oath-pricecheck/issues) for a bug or suggestion. For code changes, fork the repository, create a branch, test the change and [open a pull request](https://github.com/KhassGit/broken-oath-pricecheck/pulls). For a UI change, include a screenshot in English and describe how you tested it.

## Data and compatibility

- Windows 10/11 x64 with English Windows OCR. Screenshots are processed locally. The app discovers game data in Steam libraries. Set `BROKEN_OATH_ITEMS` to your `BrokenOath/Data/Items` directory for a custom installation.
- The market feed is checked about every five minutes. The API may cap its snapshot. All prices refer to active asking prices. Ladder equipment is indexed hourly and individual builds are fetched when opened. [Broken Oath public API](https://playbrokenoath.com/api)
- Market cache is stored in `%LOCALAPPDATA%/BrokenOathPricecheck`. The installer bundles common game artwork. Additional catalogue images may be fetched from Broken Oath Builder.

## Build from source

Windows x64, PowerShell, Node.js 22.12+ and Python 3.14 x64:

```powershell
python -m venv build-env
.\build-env\Scripts\python.exe -m pip install -r scanner/requirements-build.txt
.\scripts\build.ps1 -Python (Resolve-Path .\build-env\Scripts\python.exe)
```

Builds produce a Windows installer and portable ZIP under `release`. The build script verifies the Electron download checksum and accepts an existing archive via `-ElectronZip`.

## Credits and license

All original application code, UI adaptations, documentation and packaging were generated by OpenAI Codex at KhassGit's direction. The project incorporates components from Awakened PoE Trade. Original code is MIT licensed. Game artwork belongs to its respective owners. [Sources and licenses](SOURCES.md) · [MIT license](LICENSE)
