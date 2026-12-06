# Make your first film

This guide takes you from an empty folder to your own 60-second film. Watch an example first (the
repository README shows how): it shows what "done" looks like.

## What you need

| | Needed for | Notes |
|---|---|---|
| Node.js 20+, Python 3, ffmpeg with libx264 | everything | `brew install ffmpeg` on macOS |
| Claude Code | writing the film (research, beat sheet, scenes) | the films were made mostly with Claude Opus 5.5; use it to match what was measured |
| An ElevenLabs API key | the narrator, the music, sound effects | put `ELEVENLABS_API_KEY=...` in the project's `.env`; check that your plan includes music |
| A Mac (optional) | the free scratch voice | before you pay for the narrator, lines are timed with macOS `say`; elsewhere, generate the real voice to time them |

## 1. Set up the project

```bash
mkdir my-films && cd my-films && git init
node /path/to/pixel-studio/scripts/init.mjs --channel my-channel
```

`init` links the toolkit and skills, copies the channel files to `channels/my-channel/`, the narrator settings
to `channels/_persona/`, and the house rules to `CLAUDE.md`. Then, in Claude Code inside `my-films/`:

```
/plugin marketplace add djordjeivanovic11/cs2680-showtime
/plugin install pixel-studio@showtime
```

(From a local copy instead: `/plugin marketplace add /path/to/pixel-studio`, then `/plugin install pixel-studio@pixel-studio`.)

## 2. Make it yours (once)

`channels/my-channel/` starts as a copy of Why Arcade. Rewrite it before your first film:

- `identity.md` (name, voice, look), `format.md` (length, structure, the topic test), `pillars.md` (your topic areas);
- `brand/`: the mark and fonts; `short-brand.mjs` names the fonts and the sound logo the films use;
- `channels/_persona/voices.json`: the narrator. The default is "Annika" from the ElevenLabs Voice Library
  (`j08RBkJwvXYv5AZ961JE`). If your account rejects that id, add the voice to *My Voices* in ElevenLabs, or put
  any voice id you like here.

The command files (`/why-film`) say `films/why-arcade/`; tell Claude your channel id, or keep the default id
`why-arcade` while you learn.

## 3. Write the film with Claude

```
/why-film why do cats always land on their feet?
```

Claude loads the skills stage by stage and writes, in `films/<channel>/<slug>/`:

1. `brief.md`, a field study of existing videos on the topic, and `research/ledger.md`: every number and claim
   with its primary source;
2. `short.js`: the beat sheet (the on-screen words per beat and the narrator's line, `say`);
3. `film.js` and `scenes/`: the code that draws each shot.

It stops before anything costs money.

## 4. Voice and music (the only paid steps)

Each command prints what it would generate and the credit estimate, and spends nothing without `--generate --yes`:

```bash
node skills/voiceover/scripts/short-voice.mjs films/my-channel/<slug>                    # free: lines, characters, estimate
node skills/voiceover/scripts/short-voice.mjs films/my-channel/<slug> --generate --yes   # the narrator, one cached file per line
node skills/score-and-sfx/scripts/short-music.mjs films/my-channel/<slug>                 # free: the music request and estimate
node skills/score-and-sfx/scripts/short-music.mjs films/my-channel/<slug> --generate --yes
```

Sound effects come from `skills/score-and-sfx` (the studio's own effect library is not included, so new effects are
generated). For scale, voice, music and render came to about $0.45 a film in the studio (voice logged, the rest
estimated). The Claude Code work, priced at API rates, was a median of $5.35 per film.

## 5. Build, render, check

```bash
node toolkits/pixel-space/tools/short.mjs films/my-channel/<slug>
```

One command: timing plan, sound mix (-14 LUFS), render (1080x1920, 60 fps), checks, covers, captions. It is
cached per step, never posts and never spends. The render draws every frame, so the first one takes a while
(see the README for a measured time); `--encoder vt` speeds up drafts on a Mac.

## 6. Review it yourself

The studio reviewed every film by eye and revised it. Before you call it done:

- **Watch it twice,** with sound and muted. Look at `out/contact-sheet.png` and a few stills:
  `node toolkits/pixel-space/tools/short-frames.mjs films/my-channel/<slug> --at 0,3.2`.
- **Check every number against the ledger,** on screen and spoken. The checks below don't verify facts: in the
  project's own test, no check caught a wrong number.
- **Run the checks:**

```bash
python3 -I skills/human-voice/scripts/tells.py films/my-channel/<slug>/short.js        # machine-sounding words
python3 -I skills/character/scripts/character_check.py films/my-channel/<slug>/short.js # an empty narrator
python3 -I skills/creativity/scripts/creative_check.py films/my-channel/<slug>/short.js # template habits
python3 -I skills/attention/scripts/hook_check.py films/my-channel/<slug>/short.js      # the opening
node toolkits/pixel-space/tools/verify-mp4.mjs films/my-channel/<slug>                  # size, fps, loudness
```

- **Look for drawing faults:** hands, objects passing through each other, a wrong depth order. A new topic may
  need new kit assets; ask Claude to use the `world-builder` skill so they join the kit.

Edit `short.js` or a scene and re-run `short.mjs`; only the changed steps run again.

## 7. Publish

Nothing here posts. Upload `out/film.mp4` yourself, with the caption and cover drafts in `publish.md` and
`out/covers/`.
