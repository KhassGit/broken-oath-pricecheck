# Static Wiki patch notes

This is a full snapshot of **reviewed public summaries** (not a patch detector). The app adds these entries to its bundled history. It never needs a login or a telemetry identifier to fetch them. Feed v1 accepts material checked against the public in-game Guide; numerical changes found in game data use a separate comparison with explicit source and target builds. No comparison inferred from a missing baseline and no formula is confirmed by the snapshots alone.

| Risk | Control |
|---|---|
| Discord is late, content is unavailable, or a hotfix changes after first send | Treat the read-only Discord relay as a signal, not the public input. Verify the in-game Guide; do not infer missing content or upload Discord text, server/channel IDs, or links. |
| No change, duplicate build, stale cache, out-of-order publication | Keep a canonical patch/hotfix key, deduplicate it in validation, update on reviewed content changes only, and allow one publication at a time. Corrections and rollbacks publish reverted content with a **higher revision and newer timestamp**, not an older deployment. |
| Invalid data, forged markup or oversized response | Client and packer use the same bounded schema; no arbitrary links, remote artwork, HTML, or executable content. UI resolves terms against its catalog. Unknown terms remain plain text; new art may need a later catalog update. |
| Bad network, CDN, or publisher outage | Last valid downloaded snapshot plus bundled notes; the feed is optional. Do not retry in a tight loop or erase the history. Check only with the patch section open. |
| Cloud quotas and credentials | Serve only static files with Cloudflare Workers Static Assets, without a Worker script, KV or D1. Never attach credentials in the client. Keep deployment credentials separate from Discord; a staging or PR job gets no production secrets. Use the existing GitHub Releases channel for installers. |
| Wrong upstream version or unconfirmed mechanics | Record the exact guide build and comparison labels; omit values if unavailable. Keep data changes separate from text notes. |

## Staging and publication

Use Node 24. From a clean checkout, run:

```sh
node --test tests/wiki-patch-feed-publisher.test.mjs
node scripts/build-wiki-patch-feed.mjs --source data/wiki-patch-feed-v1.json --out build/wiki-patch-site
```

The staging directory must be empty and contains only a JSON document and static hosting metadata. The PR job checks changed content against the base revision. Do not deploy from a fork, unreviewed PR, scheduled check, or raw Discord export. In production, compare the stage with the currently served revision before upload and verify the HTTPS response, content type, revision, CORS/cache headers and hash before enabling the endpoint in a release. If the bytes already match, skip upload. Preview test data must never reach the production endpoint. The public endpoint is `https://oath-tools-patch-notes.novel-importer-team-27568.workers.dev/patch-notes-v1.json`. It uses a separate assets-only deployment; this workflow never deploys to it automatically. Do not send live requests to the admin Worker or deploy a script with this feed.
## Archive capacity

Plan a migration before 32 entries or 384 KiB, whichever comes first. The v1 client has a hard maximum of 40 entries and 512 KiB. Track both in stage output. Do not silently evict older valid articles to make room: installed-client bookmarks for feed-only notes would break. Keep v1 at a compatible final snapshot, and ship a versioned archive index and immutable per-patch pages before extending v2 history. A revision may deliberately withdraw an incorrect article, but that is not a storage strategy.