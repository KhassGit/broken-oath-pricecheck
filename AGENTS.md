# Release documentation

For each published patch, update the English README and release notes to reflect changes visible to users. Capture changed screens from the packaged application with its interface set to English. Keep repository descriptions and public screenshots in English. Use game icons alongside item names and currency amounts, and verify that each amount stays aligned with its icon.

After each patch, push the tested commit to GitHub and publish the matching tagged release with its installer, portable archive, checksums and update metadata. Verify the published assets and the README image links. Refresh the market overview screenshot whenever its navigation, filters or layout changes.

## Contributor workflow

- Keep public contributor instructions in CONTRIBUTING.md. Document a command that works from a fresh checkout and identify the relevant module when moving a feature.
- Keep source readable using the repository formatters. Keep price-check matching in desktop/pricecheck/listingFilters.mjs and stat group evaluation in desktop/statGroups.mjs. Put a regression case for changed matching behavior in desktop/tests.
- Run npm run check from desktop for renderer changes. For Python changes, run the formatting and compilation checks in CONTRIBUTING.md. State which checks actually ran in the pull request.
- For changes to OCR or desktop window behavior, exercise the affected workflow in a packaged Windows build. Distinguish screenshot replay from live gameplay in the verification notes.
- Keep each pull request focused. Include reproduction steps for bugs and explain user-visible changes. For reviews, address or discuss actionable comments before marking them resolved.
- Contributors may use the optional tools listed in CONTRIBUTING.md. Keep every required check runnable from the command line by a contributor without an AI assistant.

## Local disk usage

- Check `git status` and `git worktree list` before starting. Reuse an available checkout for sequential tasks. Use a linked worktree for concurrent edits so the checkouts share Git history.
- Use small, focused commits as recovery points for your own tracked changes. Leave unrelated edits and untracked files with their owner. Avoid copying the repository, dependencies or release staging folders as a backup.
- Run routine checks in the existing checkout. For packaging, reuse a staging directory only when its tooling supports a clean rebuild. Before retiring a staging directory, verify its owner, contents and published release assets. A clean Git status does not account for ignored artifacts.

## File and module boundaries

- Keep App.vue responsible for composing screens and connecting desktop events. Put new price-check behavior in desktop/pricecheck. Use useItemScope for base selection, useOfferPrices for offer summaries and useSavedSearches for favorite queries. Keep Sales Board query formatting in boardQuery.mjs.
- Extract a component when a panel owns its markup and interactions. Extract a composable when several reactive values implement one workflow. Keep deterministic matching and formatting functions independent of Vue and test them with Node.
- During review, name the responsibility of each changed module. When a change adds another responsibility, split it in the same patch. Avoid generic helpers or numbered file fragments.
- Store guide records by category under desktop/guides. Keep catalog search separate from article rendering. Check a new guide through category navigation and a material search, verify its recipe and illustrations, and supply all supported languages.

For packaged QA, share one build verified against its file inventory across runs. Give each run its own profile, saves and logs. Copy the build only for tests that modify its files. Close owned processes and remove disposable run state in finally; retire a temporary build after its last run. Keep screenshots outside both. Verify reuse with python scripts/check_packaged_reuse.py PATH_TO_RELEASE_ZIP: the second run must use the same executable while the archive is unavailable.

When changing catalogue cards or detail screens, connect displayed tags and categories to matching results where a destination exists. Check the visible filter, keyboard activation, and the return path to the originating entry.

When Broken Oath updates, run the game-table comparison documented in CONTRIBUTING.md. Review the affected Wiki and tool data against the installed patch before recording the new baseline.

For HUD, market, or telemetry changes, define exactly what each number measures, its authoritative source, and its start/reset/end boundaries before implementing it. Compare game and HUD values for the same player, currency and interval. Distinguish the time of a wallet transaction from a later notification, claim or telemetry upload. Replay available logs and add a regression case for delayed, duplicate or out-of-period events when they could change the result. Report gaps in evidence explicitly.

For clipboard price-check changes, replay captured game exports and exercise each supported header layout across the installed catalog with python scripts/check_clipboard_items.py before release. Check item identity, implicit and explicit modifiers, socket sections, and flavour text. Report generated cases separately from real exports.

For every game loot UI change, check the installed game catalog and textures for item-specific icons. Verify the icon-to-item mapping and render the affected loot rows before release.

Reuse the HUD data table and existing item, price and window controls when adding equivalent views. Keep HUD labels non-selectable and verify sortable column headers and keyboard interaction.

For Wiki frontend work, use the project skill in .agents/skills/oath-frontend/SKILL.md and reuse the shared Wiki controls.

## Quality and review

Follow the project formatters and linters. Separate UI, domain logic and file I/O where it simplifies the code. Run `npm run check` from the repository root before handoff.

For material behavior changes, use the project OpenSpec skills in `.agents/skills` to propose the change and agree with the user on concrete action → expected result scenarios before implementation. Apply the agreed change, verify those scenarios and archive the verified spec; cosmetic edits and straightforward refactors need no spec.

Invoke the project code-reviewer once before handoff for changes spanning multiple parts of the application or risking data loss or significant breakage. Skip automatic review for small edits. Invoke it on an explicit review request, including “сделай ревью”.

Use [evidence-check](.agents/skills/evidence-check/SKILL.md) to recheck consequential technical conclusions, disputed facts, or test results. Accept preferences and routine edits directly. Keep confirmed findings, correct only disproved parts, state evidence gaps, and continue independent work without arguing for its own sake.
