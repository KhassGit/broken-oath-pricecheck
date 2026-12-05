# Market Catalog Search

## Purpose

Distinguish a known item without a current quote from an unknown Market search.

## ADDED Requirements

### Requirement: Keep the latest usable snapshot for the selected quote source

When the live scanner does not provide a usable snapshot for the selected Market trade league, the Market table SHALL use validated history scoped to that same league. Rows, quote time and cap indication SHALL come from the same snapshot. A valid live snapshot with zero rows remains authoritative.

#### Scenario: An undated scanner message arrives before live quotes

- **GIVEN** Alpha Online v2 has a saved market snapshot with offers
- **WHEN** the scanner has no usable v2 snapshot or reports a different league
- **THEN** the Market shows the saved v2 quotes with their snapshot time and cap indication

#### Scenario: A valid live feed returns zero quotes

- **WHEN** a valid v2 snapshot contains zero rows
- **THEN** the Market does not show older offers as current

### Requirement: Keep exact no-offer catalog results

Market SHALL retain an exact known catalog match with no observed current offers when the minimum-listing filter is zero, without fabricating a price or changing the visibility of priced low-confidence rows.

#### Scenario: An exact known item has no offers

- **GIVEN** Stride of the First Oath is known in the selected catalog and has no current offers in the selected league and currency
- **WHEN** a player searches its exact name with minimum listings set to zero and low confidence turned off
- **THEN** the linked catalog row appears with empty price fields and indicates that no offers were found in the snapshot or capped sample.

#### Scenario: An exact match has no loaded quote data

- **GIVEN** the selected league has no loaded quote snapshot
- **WHEN** a player searches a known item by exact name with minimum listings set to zero
- **THEN** the row stays visible with empty price fields and indicates the offer data is unavailable, rather than reporting zero observed offers.

#### Scenario: A search has a typo or one observed listing

- **WHEN** the query is not an exact known catalog item, or the matching item has one observed listing and low confidence is turned off
- **THEN** the exception does not add a row or change the usual low-confidence rule.

#### Scenario: The user filters to listings only

- **WHEN** the minimum listing count is greater than zero
- **THEN** the exact no-offer row stays hidden.
