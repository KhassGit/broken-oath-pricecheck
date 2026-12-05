# wiki-passive-search Specification

## Purpose

Make named passive-tree nodes available from Wiki search using their published effects, including offline use.

## Requirements

### Requirement: Search named passive-tree nodes from Wiki Home

The Wiki SHALL return named public passive and keystone articles in global search, including when Steam and network access are unavailable.

#### Scenario: An offline player searches Dawnmarch

- **GIVEN** the player has only the bundled Patch 102 hotfix 1 data
- **WHEN** the player searches for Dawnmarch and opens the result
- **THEN** it is identified as a Paladin Keystone and its public effect and maximum Block penalty are shown
- **AND** returning restores the query and keyboard focus

#### Scenario: A player searches a regular passive

- **WHEN** the player searches for Cunning
- **THEN** searchable passive entries show their branches and do not invent display text or modifiers

### Requirement: Retain the last valid passive node snapshot

The Wiki SHALL use the bundled or last valid public passive node data when an update fails. A refresh SHALL NOT mark game formulas verified.

#### Scenario: An old stat-only cache upgrades

- **GIVEN** a profile has a stat-only public cache
- **WHEN** the public service offers the same patch with passive node metadata
- **THEN** the compatible snapshot is refreshed and remains searchable after a restart without the network.
