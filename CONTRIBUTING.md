# Contributing to Oath Pricecheck

Bug reports, translations, documentation and code contributions are welcome. [Open an issue](https://github.com/KhassGit/broken-oath-pricecheck/issues) for a bug or suggestion. For code changes, fork the repository, create a branch, test the change and [open a pull request](https://github.com/KhassGit/broken-oath-pricecheck/pulls). For a UI change, include a screenshot in English and describe how you tested it.

## Where to make a change

| If you want to change | Start here |
| --- | --- |
| Which listings match a price check | [listingFilters.mjs](desktop/pricecheck/listingFilters.mjs) combines rarity, base, level, implicits and mod rolls. [statGroups.mjs](desktop/statGroups.mjs) evaluates AND, NOT and other groups. |
| Ctrl+D interactions and layout | [App.vue](desktop/App.vue) owns the current search and binds it to the controls. [priceCheck.css](desktop/pricecheck/priceCheck.css) contains its scoped styles. |
| Examples of expected search results | [listingFilters.test.mjs](desktop/tests/listingFilters.test.mjs) exercises the same filtering function used by the live overlay. |
| Market, Ladder or crafting guides | [Economy.vue](desktop/Economy.vue), [Ladder.vue](desktop/Ladder.vue), [CraftGuides.vue](desktop/CraftGuides.vue) |
| Interface translations | [locale.js](desktop/locale.js). Craft guide translations live alongside their recipe steps. |
| OCR, game data or in-game search | [scanner](scanner/). The scanner emits item and market updates through [service.py](scanner/service.py). |
| Windows shortcuts, tray or window behavior | [main.cjs](desktop/main.cjs). The renderer calls it through [preload.cjs](desktop/preload.cjs). |
| Player instructions | [docs](docs/) and the player guide links in the README |

## First pull request

1. Fork the project on GitHub, clone your fork, and create a branch with `git switch -c my-change`.
2. Make one focused change. For example, a translation correction can be made in the GitHub file editor or locally. Describe how to see the correction in the application.
3. For code changes, run the checks below from the repository root. The renderer build and Python checks can run without installing Broken Oath.
4. Commit and push your branch with `git push -u origin my-change`. Open a pull request against `KhassGit/broken-oath-pricecheck:main`. A maintainer reviews the change and handles merging and releases.

## Local checks

With Node.js 22.12+ and Python 3.14 available:

```powershell
cd desktop
npm ci --ignore-scripts
npm run check
cd ..
python -m venv build-env
.\build-env\Scripts\python.exe -m pip install -r requirements-dev.txt
.\build-env\Scripts\python.exe -m ruff format --check scanner scripts
.\build-env\Scripts\python.exe -m compileall -q scanner scripts
```

For a filter change, run `npm run test:watch` in `desktop/`, add a listing that reproduces the case, and edit the matching rule until the test passes. These tests run directly in Node.js without a game, browser or API credentials. The final `npm run check` command runs formatting, tests and the production renderer build.

Use `npm run format` in `desktop/` to apply frontend formatting. Use `python -m ruff format scanner scripts` with the development environment active to format Python. GitHub runs the checks for pull requests. To exercise OCR and Windows hotkeys, build and launch the Windows application and test against an English item tooltip.

## Build from source

Windows x64, PowerShell, Node.js 22.12+ and Python 3.14 x64:

```powershell
python -m venv build-env
.\build-env\Scripts\python.exe -m pip install -r scanner/requirements-build.txt
.\scripts\build.ps1 -Python (Resolve-Path .\build-env\Scripts\python.exe)
```

Builds produce a Windows installer and portable ZIP under `release`. The build script verifies the Electron download checksum and accepts an existing archive via `-ElectronZip`.

## Player documentation

Document new controls, examples and English screenshots in the corresponding player guide under `docs/`. Keep the main README focused on installation, quick start and guide navigation.

## Optional Codex skills

The standard Git and npm workflow above works for everyone. If you use Codex, these skills from the OpenAI catalog cover common contributor tasks:

| Task | Skill |
| --- | --- |
| Review feedback on the current pull request and work through selected comments | [gh-address-comments](https://github.com/openai/skills/tree/main/skills/.curated/gh-address-comments) |
| Diagnose a failing GitHub Actions check from its logs | [gh-fix-ci](https://github.com/openai/skills/tree/main/skills/.curated/gh-fix-ci) |
| Inspect and exercise the Electron UI interactively during a layout or interaction change | [playwright-interactive](https://github.com/openai/skills/tree/main/skills/.curated/playwright-interactive) |

In Codex, ask the skill installer for the named skill. The repository's pull-request checks use the same commands that contributors run locally.

### Where to make a change

Start in `desktop/pricecheck/scanEvents.js` for scanner messages, `scanResult.mjs` for roll conversion, `usePriceSearch.js` for active search state, `desktop/pricecheck/useItemScope.js` for base filters, `useOfferPrices.js` for prices, `useSavedSearches.js` for favorites and `boardQuery.mjs` for the in-game search string. The saved-search panel owns its markup and styles. App.vue connects those workflows to the desktop window.

For crafting guides, edit the category records in `desktop/guides/`. The catalog handles search and navigation data. GuideArticle renders a recipe. Add coverage for search changes in `desktop/tests/`. Keep component, state and pure calculation boundaries explicit when extending a feature. See [the repository rules](AGENTS.md) for review expectations.

### Price-check components

| To change | Open |
| --- | --- |
| Item artwork, identity and header actions | `desktop/pricecheck/ItemCard.vue` |
| Best offer, seller, history and currency statistics | `desktop/pricecheck/PriceSummary.vue` |
| Scanned modifiers, implicit checkboxes and roll inputs | `desktop/pricecheck/ItemModifiers.vue` |
| Group editor, modifier picker options and tier ranges | `desktop/pricecheck/StatGroupEditor.vue` |
| Listing rows, currency selector and listing tooltip | `desktop/pricecheck/ListingResults.vue` |

Each component has a matching CSS file. App.vue connects the panels to the current item, saved searches and Electron events. Changes to the meaning of a condition belong in the matching functions covered by the Node tests. See [price-check verification](desktop/pricecheck/AGENTS.md) for the UI scenarios.

### Running UI tests during play

Use `--tooltip-file=<path>` for screenshot replay, or `--test-windows` for UI tests without replay. Both modes open compact, wide and market windows at the right edge of the rightmost monitor without taking keyboard focus. Use a separate `--user-data-dir` for each concurrent suite. Drive the test renderer through its automation port. Live game-input checks are a separate, explicitly interactive test.
