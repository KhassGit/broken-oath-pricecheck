## Context

The tracker stores files by report ID, but the shared log is split by UI-selection offsets. Its parser can observe several bindings within a segment and currently retains only the last ID. Filtering the final ID would throw away valid earlier records.

## Goals / Non-Goals

**Goals:** Reattribute retained, evidenced events without dropping archived data or assuming that the UI-selected league matches the game.

**Non-Goals:** Changing game league selection, rewriting player saves or publishing a build.

## Decisions

1. Bind event ranges before aggregation; carry binding across chunk boundaries, and do not infer an ID from UI selection. Split crossing visits without claiming incomplete visits are complete.
2. Keep a versioned result by stable ID and an unassigned bucket. Keep the known ID index independent of the current discovery response.
3. Build from retained logs into new state. Mark incomplete coverage explicitly and keep existing snapshots readable. Do not overwrite or silently sum potentially mixed legacy totals.

## Risks / Trade-offs

- Logs and backups can overlap or rotate. Use stable source boundaries, idempotent replay, and fixtures that split binding and event records across reads.
- Incorrect legacy attribution cannot be repaired without evidence. Preserve it as a legacy view rather than guessing.

## Migration Plan

First build and verify in a disposable profile. For an update, leave the original snapshots untouched and switch to new state only after validation. If validation fails, keep the old snapshots and report what could not be rebuilt.
