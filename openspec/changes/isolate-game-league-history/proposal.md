## Why

A single character can have history in both public leagues. A replay showed that an unknown in-game league can add currency to the selected public league because the log is partitioned by UI selection, not by game binding.

## What Changes

- Partition records using known game league IDs before aggregating them.
- Keep unidentifiable records unassigned instead of crediting a public league.
- Preserve archived league IDs and existing snapshots; only rebuild what retained logs can substantiate.

## Capabilities

### New Capabilities

- `league-history`: League-scoped history, statistics and handling of unassigned records.

### Modified Capabilities

None.

## Impact

Desktop log ingestion, league settings, personal history and statistics. No admin deployment, release, or destructive migration is included.
