## Purpose

Keep personal history and statistics attributable to the game league where the events occurred, without losing archived data.

## ADDED Requirements

### Requirement: League-scoped player history

The application SHALL attribute confirmed records by stable game league ID and SHALL keep archived histories addressable by that ID.

#### Scenario: One character in two public leagues

- **GIVEN** SameHero earned 100 gold in the old league and 900 in the new league
- **WHEN** the player opens each league's history and statistics
- **THEN** the old league shows 100 gold and the new league shows 900 gold

#### Scenario: Discovery no longer lists an archived league

- **GIVEN** the old league has stored history by its stable ID
- **WHEN** the public discovery feed stops listing that ID
- **THEN** the old league's history remains available and does not become part of the new league

### Requirement: Unassigned records do not change known totals

The application SHALL retain unidentifiable records separately and SHALL NOT attribute them to the selected or default league.

#### Scenario: Unknown binding inside a selected period

- **GIVEN** SameHero has earned 900 gold in the new league
- **WHEN** the same log reports an unknown league and 2,000 more gold
- **THEN** the new league stays at 900 and the 2,000 is unassigned

### Requirement: Preserve prior history on update

The update SHALL leave existing snapshots intact and SHALL NOT present unverifiable legacy totals as reconstructed history.

#### Scenario: The log no longer covers an existing snapshot

- **WHEN** upgrading with a legacy snapshot whose source log has been rotated away
- **THEN** the snapshot remains accessible and is marked as unverified, without silently merging it into any reconstructed total
