# Determinism: penny-cost

Frames chosen by seeded RNG (seed 2680) from 2989. SHA-256 of the 360x640 RGBA frame (first 16 hex shown).
A = Node main thread (in order) · B = fresh worker thread (reverse order) · C = Chromium 140.0.7339.186 via toolkits/pixel-space/preview.

| frame | t (s) | sequences | A | B | C | result |
|---|---|---|---|---|---|---|
| 142 | 2.367 | s01-press | `15e2205ef671d275` | `15e2205ef671d275` | `15e2205ef671d275` | match |
| 222 | 3.700 | s01-press | `e14ca8d964f924b8` | `e14ca8d964f924b8` | `e14ca8d964f924b8` | match |
| 436 | 7.267 | s04-belt | `132fe026470b03a3` | `132fe026470b03a3` | `132fe026470b03a3` | match |
| 551 | 9.183 | s04-belt | `41e01aa1d1b98803` | `41e01aa1d1b98803` | `41e01aa1d1b98803` | match |
| 877 | 14.617 | s02-inside | `5039b38a1b628fc9` | `5039b38a1b628fc9` | `5039b38a1b628fc9` | match |
| 1068 | 17.800 | s05-years | `76e758a30fcc1e85` | `76e758a30fcc1e85` | `76e758a30fcc1e85` | match |
| 1155 | 19.250 | s05-years | `057be33cec4d8654` | `057be33cec4d8654` | `057be33cec4d8654` | match |
| 1846 | 30.767 | s04b-belt-above | `27487e26122b269e` | `27487e26122b269e` | `27487e26122b269e` | match |
| 2130 | 35.500 | s06-last | `7caa88d0666f4bd8` | `7caa88d0666f4bd8` | `7caa88d0666f4bd8` | match |
| 2234 | 37.233 | s06-last | `6c9b019ed68f8c23` | `6c9b019ed68f8c23` | `6c9b019ed68f8c23` | match |
| 2256 | 37.600 | s06-last | `422df0903d3adffe` | `422df0903d3adffe` | `422df0903d3adffe` | match |
| 2288 | 38.133 | s06-last | `865436daf217d6bd` | `865436daf217d6bd` | `865436daf217d6bd` | match |
| 2353 | 39.217 | s06-last | `484e17d436edd95d` | `484e17d436edd95d` | `484e17d436edd95d` | match |
| 2616 | 43.600 | s08-loop | `95ed1d70d86e63e6` | `95ed1d70d86e63e6` | `95ed1d70d86e63e6` | match |
| 2632 | 43.867 | s08-loop | `854c64e6b771ef1e` | `854c64e6b771ef1e` | `854c64e6b771ef1e` | match |
| 2668 | 44.467 | s08-loop | `9940c3b5bc158287` | `9940c3b5bc158287` | `9940c3b5bc158287` | match |
| 2821 | 47.017 | s08-loop | `0df9dc31f613b9e8` | `0df9dc31f613b9e8` | `0df9dc31f613b9e8` | match |
| 2833 | 47.217 | s08-loop | `9d3bb098eb7c6555` | `9d3bb098eb7c6555` | `9d3bb098eb7c6555` | match |
| 2866 | 47.767 | s08-loop | `977d820ef20db1ea` | `977d820ef20db1ea` | `977d820ef20db1ea` | match |
| 2919 | 48.650 | s08-loop | `1c9c5ed06812f71e` | `1c9c5ed06812f71e` | `1c9c5ed06812f71e` | match |

**PASS**: identical pixels in every run and in the browser preview.
