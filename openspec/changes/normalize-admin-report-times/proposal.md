# Proposal

## Why

HUD and Rift reports currently send the local game clock as a UTC-shaped number. The live admin can show the wrong day or discard an otherwise valid audit as future-dated; the same local HUD chart already compensates correctly.

## What Changes

- Correct verified log-derived times where they are serialized to reports, not the persisted log and HUD representation.
- Distinguish corrected reports from legacy data and preserve old records without duplicating reconciliation rows during transition.
- Compare absolute time, league, currency, and interval against the same source before display or acceptance.

## Capabilities

### New Capabilities

- `reported-game-clock`: Convert verified game times once at the report boundary while preserving display, measurement, and storage semantics.

### Modified Capabilities

None. The active league-history change stays untouched.

## Impact

Client report serialization and admin ingestion/display compatibility. No change to league binding, wallet arithmetic, updater, game state, or persisted player data. See #232.
