# Spec Delta

## Purpose

Carry a reviewed item search from oath.tools into Broken Oath using the game's own filter language, without guessing modifier names or silently widening the query.

## ADDED Requirements

### Requirement: Use native filter text

oath.tools SHALL serialize confirmed full in-game filter labels, documented operators and comma conjunctions. It SHALL NOT shorten, fuzzy-match or infer a filter from arbitrary display text.

#### Scenario: Write the exact name and documented minimum
- **GIVEN** the player selected the confirmed filters Level of all Skill Gems and a Life minimum of 60
- **WHEN** the player opens the game-search preview
- **THEN** the preview contains the exact native terms `Level of all Skill Gems, Life 60+`, never fragments such as `Skill G`
- **AND** only the user-reviewed preview can be transferred

#### Scenario: Use a native tier modifier
- **WHEN** the selected modifier and tier are verified against the game's `Fire Resistance T1` syntax
- **THEN** the query uses that exact syntax, not an abbreviation or a substitute roll range

### Requirement: Explain filters that cannot be transferred

oath.tools SHALL name unsupported active conditions in the preview and SHALL NOT automatically send a partial query without the player's separate explicit choice.

#### Scenario: An overlay-only condition has no native equivalent
- **GIVEN** a query contains an evidenced native filter and an unsupported weighted group
- **WHEN** the player previews the game search
- **THEN** the weighted group is identified as overlay-only
- **AND** no game search starts until the player explicitly chooses to use the supported subset

### Requirement: Target only the verified Buy form

oath.tools SHALL transfer a reviewed query only to the verified Settler Wagon Market Buy form. If verification or focus fails, it SHALL stop without submitting and leave the reviewed text available for manual use.

#### Scenario: No verified Buy form
- **GIVEN** the game is on another tab, focus was lost, or the filter field cannot be located safely
- **WHEN** the player asks to send a search
- **THEN** oath.tools does not click Search, clear unrelated fields, or type into another window
- **AND** it preserves the query in the overlay for manual use

#### Scenario: Reviewed native filters reach the game
- **GIVEN** the verified Buy form is open and the player confirms the complete preview
- **WHEN** oath.tools transfers the query
- **THEN** it enters the reviewed native text verbatim in the intended filter field without selecting a suggested modifier
- **AND** Search is activated only after the intended form and entered filter text are verified
