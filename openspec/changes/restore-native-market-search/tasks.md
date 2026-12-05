# Tasks

## 1. Evidence and native query preview
- [ ] 1.1 Record the game build, verified Buy form anchors and exact supported label/operator examples using the current game. Compare returned results for a native conjunction, minimum and tier.
- [ ] 1.2 Replace fragment guessing with exact identity-backed serialization. Unit-test full names, comma conjunction, minimum, tier and unsupported/ambiguous terms, and remove the old helper after checking callers.
- [ ] 1.3 Restore the reviewed game preview and name active unsupported conditions. Verify normal overlay results are unchanged, partial transfer requires explicit approval, and the text can be copied manually.

## 2. Transfer and integration
- [ ] 2.1 Update Windows form recognition and preflight; replay current and wrong-tab fixtures and verify safe failure on missing controls, focus loss and occlusion.
- [ ] 2.2 Verify the packaged Windows overlay opens and transfers exact text in the actual game with no autocomplete selection or purchases; record recognized controls, before/after result evidence and fallback behavior. Update English help and a packaged screenshot.
- [ ] 2.3 Run affected tests and npm run check, and record one separate read-only review of the renderer-to-scanner transfer before considering the release.

## Workflow follow-up
- Archive the change only after live game and packaged verification pass.
