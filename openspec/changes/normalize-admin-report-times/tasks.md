# Tasks

## 1. Confirm boundaries

- [x] 1.1 Cover UTC, UTC+03 local midnight, unknown legacy and already-absolute inputs with representative fixtures.
- [ ] 1.2 Verify field-by-field source, formats, and DST ambiguity, including pending multipart and old snapshots.
- [x] 1.3 Agree which dates can be displayed as corrected and which must retain legacy status.

## 2. Implement and verify without rewriting history

- [ ] 2.1 Normalize supported timestamp copies during report serialization and preserve local storage and renderer behavior.
- [x] 2.2 Verify receipt, archive retention, unchanged league binding and retry behavior in isolated admin ingest tests.
- [ ] 2.3 Prove reconciliation deduplication or leave old reconciliation rows unchanged.
- [ ] 2.4 Run relevant tests and npm run check; verify actual Windows package and distinguish replay from live evidence.
