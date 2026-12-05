#!/usr/bin/env bash
# Needs the private studio repository (not included): it reads films/why-arcade/. The real output is in demo/fallback/terminal.txt.
# Stage the live demo's inputs outside films/, so nothing in the catalogue is edited during the demo.
#
#   bash demo/prepare.sh            # from the repo root; stage goes to $STAGE
#   STAGE=/some/dir bash demo/prepare.sh
#
# Free and local: copies text files, runs the beat-sheet planner and three scanners. No render, no network,
# no paid call. It never writes inside films/why-arcade/ (policy_check.py is NOT run here because it rewrites
# <film>/review/policy-check.md).
#
# What it builds under $STAGE:
#   channel/<slug>/short.js     every catalogue beat sheet except eel-volts, plus eel-volts-planted
#                               (b9's spoken line replaced by a sign-off already spoken in 10 other films)
#   plate/eel-volts/short.js    eel-volts with b10's plate replaced by a stock promotional phrase
#   edit/eel-volts/             eel-volts text + plan files with b10's number changed 860 -> 680, re-planned
#   expected.txt                the exit code each demo command gave when this script ran
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
STAGE="${STAGE:-${TMPDIR:-/tmp}/cs2680-demo}"
SRC=films/why-arcade/eel-volts
rm -rf "$STAGE"; mkdir -p "$STAGE/channel" "$STAGE/plate/eel-volts" "$STAGE/edit/eel-volts/audio"

# 1. A channel copy with the planted shared line (character_check compares a film with its sibling folders).
for f in films/why-arcade/*/short.js; do
  slug="$(basename "$(dirname "$f")")"
  [ "$slug" = "eel-volts" ] && continue
  mkdir -p "$STAGE/channel/$slug"; cp "$f" "$STAGE/channel/$slug/short.js"
done
mkdir -p "$STAGE/channel/eel-volts-planted"
sed 's/say: "Then this one fired its whole stack at once."/say: "A new why every day."/' "$SRC/short.js" \
  > "$STAGE/channel/eel-volts-planted/short.js"

# 2. A plate with a stock phrase (tells.py).
sed 's/plate: \["\*860\* volts", "the record"\]/plate: ["unlock the shocking secret", "of the eel"]/' "$SRC/short.js" \
  > "$STAGE/plate/eel-volts/short.js"

# 3. A wrong number that every text gate lets through (no scanner compares short.js with the ledger).
cp -R "$SRC/short.js" "$SRC/research" "$STAGE/edit/eel-volts/"
cp "$SRC/audio/timing.json" "$SRC/audio/voice-durations.js" "$STAGE/edit/eel-volts/audio/"
cp "$SRC/audio/timing.json" "$STAGE/timing.before.json"
sed -i.bak 's/plate: \["\*860\* volts", "the record"\]/plate: ["*680* volts", "the record"]/' "$STAGE/edit/eel-volts/short.js"
rm -f "$STAGE/edit/eel-volts/short.js.bak"

run() { "$@" > /dev/null 2>&1; echo $?; }
{
  echo "staged $(date -u +%Y-%m-%dT%H:%MZ) at git $(git rev-parse --short HEAD)"
  echo "character_check original eel-volts            exit $(run python3 -I skills/character/scripts/character_check.py $SRC/short.js)"
  echo "character_check planted line                  exit $(run python3 -I skills/character/scripts/character_check.py "$STAGE/channel/eel-volts-planted/short.js")"
  echo "tells original eel-volts                      exit $(run python3 -I skills/human-voice/scripts/tells.py $SRC/short.js)"
  echo "tells planted plate                           exit $(run python3 -I skills/human-voice/scripts/tells.py "$STAGE/plate/eel-volts/short.js")"
  echo "beatsheet on 680 copy (re-plans it)           exit $(run node toolkits/pixel-space/tools/beatsheet.mjs "$STAGE/edit/eel-volts")"
  echo "tells on 680 copy                             exit $(run python3 -I skills/human-voice/scripts/tells.py "$STAGE/edit/eel-volts/short.js")"
  echo "hook_check on 680 copy                        exit $(run python3 -I skills/attention/scripts/hook_check.py "$STAGE/edit/eel-volts/short.js")"
  echo "'680' rows in the copied ledger               $(grep -c '680' "$STAGE/edit/eel-volts/research/ledger.md")"
  echo "timing.json lines that differ after the edit  $(diff <(python3 -m json.tool "$STAGE/timing.before.json") <(python3 -m json.tool "$STAGE/edit/eel-volts/audio/timing.json") | grep -c '^[<>]')"
} | tee "$STAGE/expected.txt"
echo "stage: $STAGE"
