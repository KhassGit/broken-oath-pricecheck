# Design

## Context

The dormant renderer path is gated by showGameMarket. The old boardPhrase helper guesses seven-character fragments; scanner/game_search.py looks for Sales Board and clears the form before locating every requested control. The current player screenshot shows Settler Wagon, Market, Buy, Filters, and a field accepting a full gem modifier name. The tooltip documents comma conjunctions and shows examples including Life 60+, Fire Resistance T1, and Sockets 4+. These are UI observations, not proof of bounded ranges or automatic submission.

## Goals / Non-Goals

**Goals:** Keep the existing overlay search unchanged, show users exact outgoing terms, and transfer only against the verified native form.

**Non-Goals:** Approximate search translations, changing the game, reading its process memory, buying items, treating a shortened term as equivalent, and passing an unsupported condition as a broader query.

## Decisions

1. Use exact source-backed mapping between overlay modifier identity and native filter labels. Store evidence for all emitted operators and labels; unsupported rules stay visible. A literal derived by slicing an overlay description is not evidence. Delete the fragment generator when there are no callers.
2. Keep serializer and preview pure with respect to the game. Use distinct submit for complete versus explicitly reviewed partial conditions. Do not silently omit bounds, tiers, scope or stat groups.
3. Reuse the explicit overlay action and tested game transport only after updating the form anchors. OCR may locate controls and verify the exact field, never pick a modifier or interpret suggestions. Preflight every required field before entering anything, double-check ownership/focus, avoid global Clear and avoid any autofill click. If exact verification fails, stop and retain the text for manual use.
4. Use game-screen fixtures and a Windows build with isolated profiles for regressions, then repeat against the actual game without buying anything or saving searches. Keep the action disabled in public packages until the live transfer is verified.

## Risks / Trade-offs

- The game can show typed text before actually applying a filter. Confirm result changes with a known control query, not just a successful key injection.
- Current screenshots show English anchors and syntax; other game languages or unknown layouts must fail closed until evidenced. Overlay UI language does not require guessing a localized game term.
- Search limits, unit conventions and compatibility may differ by modifier. Skip unsupported forms (including full ranges until tested) with the exact omitted condition visible.
