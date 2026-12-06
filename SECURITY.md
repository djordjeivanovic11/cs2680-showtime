# Security

## Reporting a problem

Please report security problems privately, through GitHub's
[private vulnerability reporting](https://github.com/djordjeivanovic11/cs2680-showtime/security/advisories/new),
not in a public issue. Include what you found, how to reproduce it and what it could affect. I'll reply within a
week.

## What to know before you run the plugin

- **Hooks run local commands.** `pixel-studio/hooks/hooks.json` makes Claude Code run the plugin's own Node and
  Python scripts at session start and after edits (they print guidance and run free checks). Read that file before
  you install the plugin, as you would for any plugin.
- **Keys stay in `.env`.** The only key the plugin uses is `ELEVENLABS_API_KEY`, read from `.env` in your project.
  `.env` is ignored by git. Never commit it, and never paste a key into a film's files or an issue.
- **Spending asks first.** Every step that calls ElevenLabs prints a dry-run estimate and waits for your yes.
- **Remote rendering is off.** `toolkits/pixel-space/render/remote.json` ships disabled, and `--no-remote` keeps
  every render on your machine.
- **No network during a render.** Drawing a frame reads only the film's folder and the kit.

## Supported versions

Only the latest commit on `main` is supported.
