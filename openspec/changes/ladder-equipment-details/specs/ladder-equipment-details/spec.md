# Spec Delta

## Purpose

Players can inspect all modifiers on equipment worn by a ladder character and follow the item to the market.

## ADDED Requirements

### Requirement: Inspect equipped gear

The ladder SHALL open a scrollable details dialog when a player activates an equipped item.

#### Scenario: Inspect a long item

- **WHEN** a player clicks an item or activates its focused button with Enter or Space
- **THEN** the dialog shows that item's name and modifiers, and the final modifier can be reached by scrolling with the mouse or keyboard.

#### Scenario: Return to the build

- **WHEN** a player uses Close or Escape
- **THEN** the dialog closes and focus returns to the originating equipment button.

#### Scenario: Look up a listing

- **WHEN** a player selects Market in the dialog
- **THEN** the market opens with the base, unique identity and rarity of that equipped item.
