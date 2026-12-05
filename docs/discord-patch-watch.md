# Discord Patch Watch

This read-only connectivity check covers the private announcement relay configured
by the maintainer. The workflow never posts to Discord, opens a GitHub issue,
uploads an artifact, or includes a message, username, channel ID, or private
link in output. Only fixed diagnostic codes are emitted.

- Configure repository Actions secrets `DISCORD_PATCH_WATCH_TOKEN` (bot token)
  and `DISCORD_PATCH_WATCH_CHANNEL` (the numeric guild and channel IDs joined by
  a colon). Never put them into the source file or a workflow input.
- The bot only needs **View Channel** and **Read Message History** in the relay.
  Do not give it Send Messages or Administrator. For full announcement content,
  the Discord developer portal's **Message Content Intent** may be required.
- Run **Discord Patch Watch access check** on `main` to validate it manually. A scheduled check also runs every 30 minutes from main. PR builds
  use only mocked responses and never have a live Discord step.
- `CHANNEL_OK_RELAY_READABLE` confirms that received forwarded announcements have
  text. `CHANNEL_OK_NO_RECENT_RELAY` means the channel was readable but the
  recent window had no forwarded announcement. `CHANNEL_OK_RELAY_CONTENT_EMPTY`
  means relays were present with no readable fields; verify the intent setting
  and that the forwarded source message actually has text.

No private announcements are added to the existing public game-data watch or
published to the Wiki. That behavior would require an explicit policy for what
can be carried out of the private relay.
