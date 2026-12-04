## Context

The renderer imports before mounting. The Electron main process currently reads a scanner payload from the local game and the renderer rejects builds below the embedded baseline. The project already reads public static JSON from a dedicated GitHub data branch for market history; there is no equivalent Wiki channel in the current checkout.

## Goals / Non-Goals

**Goals:** Ship a compatible data-only client update path, keep the previous offline snapshot on failure, and visibly distinguish published, cached, built-in and local sources.

**Non-Goals:** Changing Steam files, distributing raw game archives, replacing app updates for schema changes, or treating published tables as verification of simulation formulas.

## Decisions

1. Use a dedicated static Wiki data branch in the existing project repository, separate from release tags and market history; use a fixed HTTPS origin. Produce the artifact from an approved patch-data source controlled by maintainers, not from end-user PCs.
2. Use a compact manifest with schema version, game patch, monotonic data revision, publication time and SHA-256 for an immutable payload. Publish the payload before updating the manifest. Export reviewed projection fields only; exclude raw assets, local paths and game or account records.
3. Validate version, payload size, shape and digest in the Electron main process before exposing data to the renderer or atomically replacing the cache. Prefer published or cached data over local data while available. Built-in data remains the baseline; local import is a labelled fallback and does not change published verification.
4. Load coherent data before building Wiki indexes. Do not mix tables from different patches. Avoid forcing a reload mid-interaction. On opening, check freshness with a short deadline and use a validated cache on timeout.

## Risks / Trade-offs

- A channel cannot produce Patch 103 by itself. A maintainer needs an approved, up-to-date input source and has to review the projected changes.
- A digest detects mismatched bytes, not a compromised publisher. Limit writes to the data branch and require review before advancing the manifest.
- Some Wiki tables share renderer data with calculators. Validate compatibility and keep formula verification separate from data freshness.

## Public API Coverage

Use only the studio's public API as input for the public projection: https://api.playbrokenoath.com/. Do not export the local scanner snapshot or fill gaps from raw game files. Exclude hidden values, credit the public API, and gate refresh on game_data_updated_at so same-build hotfixes are detected.

The live Patch 102 hotfix 1 index and passive tree were checked on 2026-12-04: 1,770 nodes and 1,800 grouped stat signatures match the installed data, including all 118 Life rows and all 35 Fire-tagged rows. The live index lists files for abilities, item/affix data, runewords and Cube recipes. It does not list standalone Forge, boss reward or Codex tables; coverage for those pages must not be inferred from local data. Start with passive tables, add further slices only after mapping and validating their public fields, and label version/source on each slice. Keep uncovered sections at their applicable baseline without calling them current for the new patch.


## Migration Plan

First test a fixed fixture server and an isolated client profile. Verify an old or absent local installation, a same-patch data revision, a bad download and offline startup. Initial deployment of the channel client and publishing any public artifact are separate from local verification.
