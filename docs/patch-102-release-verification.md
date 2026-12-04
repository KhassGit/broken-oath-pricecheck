# Patch 102: release verification for oath.tools 1.4.218

## What the green build means

[Windows package check 47429066708](https://github.com/KhassGit/oath.tools/actions/runs/47429066708)
built commit `38598f215e52defbefa001d48d89781d45cc3149`. It passed the root
`npm run check` (including 111 Node tests), generated the installer and portable
ZIP, verified their SHA256, checked the installer SHA512 and version against
`latest.yml`, checked the ZIP version and saved the QA artifact. The CI runner
did not have Broken Oath: it skipped installed-game OCR and `build.ps1` used the
bundled data path without running the installed-game comparison. This was not a
release or an installed-game sign-off.

The artifact's portable executable subsequently ran on Windows in a disposable
profile: the selector distinguished Alpha Online v1 and v2, and the public Wiki
IPC returned Patch 102 hotfix 1. Public and installed passive projections match
across all 1,800 grouped entries. The downloaded ZIP and installer SHA256 matched
the CI manifest. This is not a real install/upgrade or a live farming session.

## Installed-game review

Read-only comparison against Steam build 27148559 finds 128 of 275 JSON paths
different (119 modified, 7 added, 2 removed). The shipping executable and PAK
also differ; those two are not part of 128. Watching actual file opens by the
Wiki projection, passive tree, boss-rewards, drop-sources and boss-locations
entry points found 37 of the changed paths in use. The other 91 were not read
by those entry points, not necessarily unused elsewhere. The data audit did
not make or record a new baseline.

| Input group | Count | Verified and corrected | What still matters for release |
| --- | ---: | --- | --- |
| Catalog paths and art | 1 | No direct read of the changed path-prefix table in the tested projections. Candidate boot and both Windows packages passed. | Not a demonstrated release regression. Still check identity and asset resolution for a newly added base or unique when updating the bundled catalog. |
| Gameplay (passives; skills; monsters; Forge; FX and documentation) | 83 | Passive projection parity and packaged IPC passed. 36 paths have the basename `fx.json`, with no read in the sampled tool projections. Compared 104 gems (55 records changed), 115 supports (27 changed), and 457 monsters. | Skill/monster and loot scaling values changed, including the early-boss, early-monster and Guardian damage blocks. Forge materials and recipes, and vow shares, changed. Review the calculations and supported operations against the actual game before marking them verified. FX and presentation-only differences are not standalone release blockers. |
| Items (price-check, rolls, Cube and drops) | 16 | Passed 16 clipboard tests, 14 comparison-card tests, and an audit of 71 Riven affixes against the installed game. The fixtures contain captured and generated cases. Fixed recognizing the old trap-idol tooltip under the new catalog label. Historic out-of-range values are read but don't get a made-up modern tier; added valid newer examples. The installed projection contains 57 Cube recipes vs 55 bundled; 21 existing recipe records differ, with no change to their top-level op/rules fields. | New `SigilDanger` and `SigilTemper` have no named simulator implementation. Verify that only supported recipes can execute; verify changed inputs/outputs and relevant form/roll behavior. Halo standing Orbit damage: catalog range **30–35%** (both installed and public); patch notes **12–14%**; actual in-game range **unconfirmed**. No change to Halo was made; this one disputed value does not prevent investigating unrelated groups. |
| Rifts (reward tables, maps, bosses and HUD) | 25 | Five changed inputs are read by the sampled importer. Core jackpot input changed from 16.8% to 14.7%. Aegis and Mardoth examples now use the same named-source data as the drop table: Patch 102 projections `1/150` and `1/4400`. Kindled Ward catalog base 20 and Deepforge Halls multiplier 4 matched. Two-league and unknown-history log replays passed; archived snapshots were left intact. | Changed jackpot weights, chase/loot pools and unchanged hard-coded formula assumptions must be verified together. Matching one input or retaining old synthetic examples cannot certify probabilities. Desktop replays do not verify live telemetry or the admin server; no admin deployment or rewrite is part of this release. |
| UI / Codex | 3 | The Codex imports one of these changed files. Comparing the complete projection to bundled Codex yielded 22 added, four absent from the projection and 111 changed records among shared IDs; these reflect the full projection, not just this folder. | Preserve curated entries and spot-check translations, links and navigation for the changed public material. This is not evidence that the game formulas failed. |
| Zones | 0 | No changes under the monitored directory. | Not a release blocker. This does not imply Rift destinations are unchanged. |

Ladder Sim DPS is separate from the desktop combat snapshot: the ladder job
reads `totalDps` from the external Builder and supplies skill, enemy and Rift
parameters. The Builder's version is not pinned in that job. Verify and label
its revision and game-data version separately; the packaged application tests
do not establish live Ladder DPS accuracy.

### Cube rename replay

The installed export changed the name of eight previously supported rows. Two
red operations changed only the displayed name. Five now explicitly name
Quality among the preserved attributes; replaying the old simulator with
Quality 20 verified that it already retains it in all five cases. Socket
Boring now spells out one rune plus one jewel; the structured price and socket
limits are unchanged. The two-rune Blank Slate action remains separate.
Public and installed recipe records agreed for all eight.

The importer now preserves their simulator route only for those exact
changes; a different material price, retention rule, or operation remains
outside the compatibility rule. The two new sigil operations remain
reference-only. This checks documented input and simulator behavior, not a
fresh in-game execution of every operation.

## Release gate

The original installed-game check exited 1 before input acceptance was separated from formula review. The game review manifest must not be
updated merely to clear the comparison, and downloadable QA files must not be
treated as a public release. The remaining substantive checks are the changed
runtime inputs and formulas above, followed by packaged replay on the final
SHA and an auto-update check from 1.4.217 after publication. Public Latest and
its update metadata currently still serve 1.4.217.

### Release candidate follow-up

The existing in-game guide describes 10% more jackpot chance per Core Pressure
step. The calculator has no Pressure input and applies a 25% boost per intact
slot. The interaction, cap and eligibility are not established. The Core UI
now calls the output an unverified estimate. The two Halo ranges remain
separately attributed; no verified live roll is claimed.

The public v1 SC Trade ladder returned zero heroes after the reset but the
project's saved index had 533 rows. An empty live feed no longer hides a saved
index for an ended league. The sampled old detailed profile returned HTTP 400
on both public endpoints; the archive stores summary fields, not complete
equipment, and no full archived build was recovered. A sampled v2 build loaded
successfully via the official API. Builder currently serves its shell with
`app.js?v=690`; this does not establish a formula version for saved DPS scores.

The Patch 102 hotfix 1 bundled passive projection uses the same public-only
projector as the live Wiki. It does not update the combat or loot baseline.

Offline Wiki also bundles the public fields of 104 skill gems, 115 support gems,
461 unique item records, and 63 Oathwords. Gem stat fields and Oathword rune/base
tuples were compared against the installed export. The pinnacle void crown
name differs in the public and installed exports, so its original bundled text
was preserved. The raw unique modifier ranges agree; this does not prove that
every in-game tooltip or applied modifier uses those numbers. Forge and drop
runtime formulas have not been marked verified.

The Windows portable on c53047d displayed bundled passives with public fetch
and local import unavailable, switched between live Alpha v2 and saved v1 rows,
and used v2 SC Trade as an explicitly separate reference for v2 SC SSF.

### Input acceptance and formula review are separate

The release input manifest pins the exact Patch 102 tables and runtime files.
A changed, added, or removed file fails the default build gate. Accepting
those inputs does not update the formula registry, which contains no confirmed
Patch 102 digest. Core and Guardian estimates, calculated source columns, and
market odds remain labelled unverified. Catalog weights are not odds.
