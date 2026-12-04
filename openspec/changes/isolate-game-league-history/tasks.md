## 1. Partition game events

- [x] 1.1 Resolve confirmed game binding ranges before aggregation; replay one character with old, new and unknown IDs across chunk boundaries.
- [x] 1.2 Retain unassigned records separately; verify wallet gains and visits never enter a public league by default and replay is idempotent.

## 2. Preserve history

- [x] 2.1 Preserve the historical league ID index; test that the old history remains accessible when discovery stops listing its ID.
- [x] 2.2 Build versioned history without modifying previous snapshots; test both retained and unavailable logs in disposable profiles.

## 3. Integration

- [ ] 3.1 Verify the packaged history and statistics views in both leagues and the unassigned case; record replay separately from live evidence.
- [x] 3.2 Run the affected tests and npm run check; review unrelated working-copy failures separately.
