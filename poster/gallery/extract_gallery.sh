#!/usr/bin/env bash
# Poster gallery: one still frame from each of 15 finished films, plus one from each posted Reel (no render, no encode).
# Reads the existing master MP4s and writes <slug>.png (1080 x 1920) here, plus gallery.json.
# Run from anywhere:  bash poster/gallery/extract_gallery.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"          # repo root
# slug | seconds into the film | the film's question (the `question`/`title` in its short.js)
LIST="popcorn-pop|30|why does popcorn pop?
voyager-distance|45|how far away is voyager 1 now?
zebra-stripes|48|why do zebras have stripes?
octopus-hearts|46|why does an octopus have 3 hearts?
napoleon-height|18|was napoleon actually short?
move-37|46|why did move 37 shock the world?
diamonds-neptune|21|does it rain diamonds on neptune?
lego-tower|54|how tall can a lego tower get?
emu-war|51|did australia lose a war to emus?
tunguska-1908|24|what blew up over siberia in 1908?
print-money|38|why can't we just print more money?
starlings|46|why don't starlings crash?
chameleon-tongue|33|how fast is a chameleon's tongue?
roller-coaster-loops|27|why aren't roller coaster loops round?
fall-through-earth|13|how long to fall through the earth?"
json="["
first=1
while IFS='|' read -r slug t q; do
  src="films/why-arcade/$slug/out/film.mp4"
  ffmpeg -nostdin -v error -y -ss "$t" -i "$ROOT/$src" -frames:v 1 "$HERE/$slug.png"
  [ $first -eq 1 ] || json+=","
  first=0
  json+=$'\n'"  {\"slug\": \"$slug\", \"file\": \"$slug.png\", \"time_s\": $t, \"question\": \"$q\", \"source_mp4\": \"$src\"}"
done <<< "$LIST"
json+=$'\n'"]"
printf '%s\n' "$json" > "$HERE/gallery.json"
# the 5 Reels posted to Instagram (../fig-instagram.csv), one still each, for the Instagram panel
IG="yugo-cheapest-car|30
gta-hotel-leak|6
gta-cop-bug|22
owl-head-270|33
grand-theft-auto|38"
mkdir -p "$HERE/ig"
while IFS='|' read -r slug t; do
  ffmpeg -nostdin -v error -y -ss "$t" -i "$ROOT/films/why-arcade/$slug/out/film.mp4" -frames:v 1 "$HERE/ig/$slug.png"
done <<< "$IG"
echo "wrote $(ls "$HERE"/*.png | wc -l | tr -d ' ') frames and gallery.json"
