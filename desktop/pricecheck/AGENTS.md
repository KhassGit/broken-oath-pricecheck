# Price-check changes

Use the [component map](../../CONTRIBUTING.md#price-check-components) to choose the owner of a change. Keep shared search state in the caller so that restoring a saved search updates both the editor and its results. Keep transient UI state such as expanded groups and hovered rows in the panel that renders them. Declare component events and models where they are emitted.

Run `npm run check` from `desktop/`. For panel moves, exercise the affected rows below in the packaged application and report which inputs and results you checked.

| Change          | Regression to exercise                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| Modifier inputs | Toggle an implicit and an explicit mod. Check the bounds on a damage-range mod. Save and restore the query.          |
| Stat groups     | Add a group, search for a rule, change its bounds or tier, and remove it. Confirm that the matching listings update. |
| Listings        | Change currency, inspect a listing, dismiss its tooltip and jump to results in both window layouts.                  |

When a recurring review issue reveals a missing convention, add one concrete example or executable regression check next to the affected feature. Keep this file focused on price-check behavior; repository-wide commands belong in the root instructions.

During play, use the packaged replay or --test-windows mode for UI tests. Keep windows on the rightmost monitor and preserve foreground focus.
