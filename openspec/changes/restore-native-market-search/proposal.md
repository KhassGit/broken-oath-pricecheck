# Proposal

## Why

The overlay's disabled game-search integration guesses fragments of modifier names and targets the old Sales Board layout. The current Settler Wagon Market Buy form exposes a native filter field with documented examples, so players should be able to transfer a search without guessed modifier text.

## What Changes

- Restore an explicit Search in game action and preview the exact text that will be sent.
- Serialize only evidenced, full native filter terms and supported operators. Keep unsupported overlay conditions visible and never silently broaden the search.
- Recognize the current Settler Wagon Market Buy form before typing or submitting; if the form or field cannot be verified, leave it alone and offer the preview for manual use.

## Capabilities

### New Capabilities

- native-market-search: Transfer a reviewed overlay search to the game's Market Buy form with exact native filters.

### Modified Capabilities

## Impact

Price-check preview and query formatting, Windows game form recognition and transfer, tests and English player documentation. No changes to listing matching, saved search schema, game files, transactions, telemetry, or game state outside the search form. GitHub issue #227.
