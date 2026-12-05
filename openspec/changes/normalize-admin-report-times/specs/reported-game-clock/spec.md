# Reported Game Clock

## Purpose

Record the correct instant for verified game events in reports without reinterpreting existing local HUD or server history.

## ADDED Requirements

### Requirement: Resolve report times without changing local measurements

A report SHALL convert verified local game timestamps once to absolute instants at serialization. The client SHALL preserve league identity, durations, totals, local HUD behavior and already-absolute timestamps.

#### Scenario: Local midnight in UTC+03

- **GIVEN** a confirmed local Rift pickup at 00:01 on December 5
- **WHEN** the client reports it
- **THEN** the report contains 21:01 UTC on December 4, the admin shows 00:01 MSK on December 5, and the same pickup is counted once in the local HUD.

#### Scenario: No offset or an already-absolute field

- **GIVEN** a verified UTC-clock sample or a version receipt, save mtime, or league selection already expressed as an instant
- **WHEN** the client reports it
- **THEN** the existing instant is unchanged and no field is shifted twice.

### Requirement: Keep ambiguous history separate from verified report times

The app SHALL NOT guess an offset for unverified historical records or overwrite an archived snapshot based only on the current timezone. Replays and retries SHALL NOT create duplicate reconciliation visits.

#### Scenario: Older saved history remains available

- **GIVEN** an old report without reliable source timezone and a new confirmed log event
- **WHEN** the new report is accepted
- **THEN** the old history remains accessible in the same league without a guessed correction, and the new confirmed event displays the correct time.

#### Scenario: A corrected audit overlaps a legacy row

- **GIVEN** an already recorded Rift and another copy of that Rift using corrected time
- **WHEN** a corrected report arrives or is retried
- **THEN** the audit is either reconciled under an established identity or deferred; it never creates two counted visits or merges different leagues.
