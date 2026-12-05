# Design

## Context

The local HUD stores the game's wall-clock fields in a UTC-shaped number. Its chart inverts that encoding and the recent-income buckets already look up the correct local minute. League ownership uses byte ranges in the log. The admin receives some log-derived numbers directly and interprets them as instants.

## Goals / Non-Goals

**Goals:** Correct times at the report boundary; separate legacy timestamps from verified instants; keep reports compatible and replay-safe.

**Non-Goals:** No reset, rewrite, inferred backfill, change of league identity, change to farm arithmetic, or schema migration in this candidate.

## Decisions

- Convert only explicitly identified copies of log fields. Rift visits, clear reports, loot events, attached fight timestamps, last-log metadata, currency diagnostic events and a local gold reconciliation time are candidates. Keep the receipt, build save mtime, farm report time, market quote date, league selection time and elapsed durations unchanged.
- Track the basis on new snapshots. If an event's offset cannot be established, leave it identified as legacy rather than applying a guessed offset. Use date-aware conversion where the evidence supports it. A timezone change or ambiguous daylight-saving interval limits what can be verified.
- Keep existing Rift history partition keys and staged-upload revision semantics. Validate both one-part and multipart envelopes. Do not edit the other agent's combat branch.
- Reconciliation uses start time in its current server key. A numeric correction alone can create duplicates. Defer corrected reconciliation rows until tests show an existing verified identity or an explicit safe transition. Fix independent event times without re-keying legacy rows.

## Risks / Trade-offs

- A partial correction should not be described as fully corrected history; label legacy records explicitly wherever distinction is available.
- A failed or delayed receipt must not hide newer and older records or move them between leagues.
- Replay establishes conversion and isolation, not live fight or DPS accuracy.
