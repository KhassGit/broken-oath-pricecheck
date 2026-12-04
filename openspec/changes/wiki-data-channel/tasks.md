## 1. Export and review data

- [ ] 1.1 Export a Patch 102 projection and manifest using approved input; test schema, deterministic digest and removal of local paths and user data.
- [ ] 1.2 Document the payload-first publication procedure and test it on a fixture host, without publishing to production.

## 2. Read and display compatible snapshots

- [ ] 2.1 Fetch and validate a manifest and immutable payload; exercise an absent game, an old game and a same-patch update against a local test server.
- [ ] 2.2 Save only validated data atomically, and test unchanged cached bytes after a timeout, invalid digest or downgrade.
- [ ] 2.3 Display patch and source and keep the fallback usable; verify the Wiki index, the stats and damage guide tables and an offline reopening.

## 3. Verify and hand off

- [ ] 3.1 Run affected tests, npm run check and a packaged replay in an isolated profile, documenting any unverified paths.
- [ ] 3.2 Review the code and data boundaries once before delivery; report separately what is locally verified and what is published.

## Short patch

The first slice uses the official public passive tree directly on desktop, with per-profile caching and five-minute minimum refresh spacing. It does not publish an artifact, use game installation data as a public source, or replace the separate channel planned above.

- [x] 4.1 Verify the live Patch 102 hotfix 1 data through renderer startup with no game, Patch 101 and an offline cache.
- [x] 4.2 Run the affected tests, lint and renderer build. Record the pre-existing CraftGuides.vue formatting failure and the installed table baseline gate.
- [ ] 4.3 Verify the short patch in an isolated packaged Windows profile once the installation build gate is resolved.
