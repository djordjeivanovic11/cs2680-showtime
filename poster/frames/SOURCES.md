# Poster frames: where each one comes from

Single stills pulled from masters that already existed; no video was rendered or re-rendered.
Command per frame (run in the private studio repository, not included, from films/why-arcade):

    ffmpeg -ss <t> -i <film>/out/film.mp4 -frames:v 1 -vf scale=720:1280:flags=neighbor <out>.png

| file | master | t (s) | what is on screen |
|---|---|---|---|
| eel-volts-t54.png | films/why-arcade/eel-volts/out/film.mp4 | 54 | beat b10: "860 volts / the record", source line "de santana et al. 2019 · measured in air" |
| octopus-hearts-t3.png | films/why-arcade/octopus-hearts/out/film.mp4 | 3 | opening question, live number 46 bpm |
| pistol-shrimp-t52.png | films/why-arcade/pistol-shrimp/out/film.mp4 | 52 | live number 4,700 °c, bubble vs lava meter |
| yugo-cheapest-car-t3.png | films/why-arcade/yugo-cheapest-car/out/film.mp4 | 3 | opening question, live number $3,990 |
