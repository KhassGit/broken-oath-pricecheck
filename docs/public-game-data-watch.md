# Public game data watch

The **Public game data watch** workflow runs on GitHub-hosted runners twice an hour. It does not need Steam, Discord credentials, a user's game files, or a maintainer's PC.

- It compares the [official game-data index](https://api.playbrokenoath.com/v1/game-data/index.json) with the last acknowledged build and data revision. An unchanged build with a newer data timestamp is a possible hotfix. The frequently updated generation time is not a game patch.
- It checks [Steam's official developer announcements](https://store.steampowered.com/news/app/5452900) independently. An announcement can describe a future playtest without changing the tables, and game data can change without a Steam announcement.
- A new signal creates a linked issue once. PR runs use read-only permissions and never open issues. This flow does not publish Wiki data or release a Windows build.

Review new signals before advancing `scripts/game-data-monitor-baseline.json`. Check the game-data schema, source build, public fields, and source dates. Do not copy unreleased or hidden records, raw game files or formulas inferred from metadata. See [wiki-data-channel](../openspec/changes/wiki-data-channel/proposal.md) for the read-only snapshot and cache design.

A failed source makes the check visibly fail; the other source can still report a verified change. Unchanged data does not produce an issue or a commit. If the job stops running, check **Actions → Public game data watch**, re-enable it if disabled, and choose **Run workflow**. [GitHub pauses scheduled workflows in inactive public repositories](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows); this check should not be the only freshness watchdog for an unmaintained repository.
