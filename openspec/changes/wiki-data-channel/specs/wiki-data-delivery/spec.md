## Purpose

Deliver reviewed Wiki data independently of local game installation and keep the last valid data available when the network is unavailable.

## ADDED Requirements

### Requirement: Wiki updates without updating the game

The desktop Wiki SHALL load a newer reviewed compatible snapshot from the project data channel without requiring installation or update of Broken Oath or an application update for each data revision.

#### Scenario: Game missing or older than the published snapshot

- **GIVEN** the channel publishes a reviewed Patch 102 snapshot
- **WHEN** a reader with Patch 101 or no game opens the Wiki
- **THEN** the Wiki shows Patch 102 and identifies the published source without requesting a Steam update

#### Scenario: A reviewed correction is published for the same patch

- **WHEN** a later compatible reviewed revision is published for the displayed game patch
- **THEN** the next Wiki opening uses the corrected data without an app update

### Requirement: An invalid refresh cannot replace known data

The Wiki SHALL keep the last valid compatible published snapshot when refresh fails, and SHALL NOT downgrade it based on older local data.

#### Scenario: Remote response is invalid or unavailable

- **GIVEN** the Wiki has cached Patch 102
- **WHEN** the server is offline, returns invalid data, or offers an older patch
- **THEN** the Wiki retains Patch 102 and displays that it is using saved data

#### Scenario: First use without a valid downloaded snapshot

- **WHEN** no valid published snapshot is reachable or saved
- **THEN** the Wiki remains usable using its built-in baseline or a newer compatible local snapshot clearly labelled as local

### Requirement: Publishing does not expose a reader's machine

The channel SHALL contain only reviewed public Wiki fields and version metadata. Opening the Wiki SHALL NOT upload local game files, installed version, player data, or local paths.

#### Scenario: Snapshot export and download

- **WHEN** a maintainer exports a snapshot and a reader downloads it
- **THEN** the snapshot contains no machine-specific fields and the reader sends only a request for the public data artifact

### Requirement: Input acceptance does not verify formulas

The release check SHALL reject any change to the accepted data or runtime
files. The Wiki SHALL require independent evidence for a formula review and
label unverified estimates where shown.

#### Scenario: Accepted Patch 102 has unreviewed formulas

- **GIVEN** the installed files match the accepted Patch 102 input manifest
- **AND** there is no independent formula review for that digest
- **WHEN** the player opens a drop estimate
- **THEN** the input check passes and the estimate remains labelled unverified

#### Scenario: Steam changes one input after acceptance

- **WHEN** a tracked table or runtime file changes, is added or is removed
- **THEN** the default build input check fails until the new inputs are reviewed
