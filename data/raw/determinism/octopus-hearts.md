# Determinism: octopus-hearts

Frames chosen by seeded RNG (seed 2680) from 3960. SHA-256 of the 360x640 RGBA frame (first 16 hex shown).
A = Node main thread (in order) · B = fresh worker thread (reverse order) · C = Chromium 140.0.7339.186 via toolkits/pixel-space/preview.

| frame | t (s) | sequences | A | B | C | result |
|---|---|---|---|---|---|---|
| 188 | 3.133 | s01-hook | `a5be41876fb8fb35` | `a5be41876fb8fb35` | `a5be41876fb8fb35` | match |
| 295 | 4.917 | s01-hook | `21fab063cf3164b5` | `21fab063cf3164b5` | `415e90ac0dad26f2` | **MISMATCH** |
| 577 | 9.617 | s02-gillhearts | `d9b26d834417cfb0` | `d9b26d834417cfb0` | `d9b26d834417cfb0` | match |
| 731 | 12.183 | s03-gills | `dd4fc662735f78fa` | `dd4fc662735f78fa` | `69cbc48e595d29ce` | **MISMATCH** |
| 1162 | 19.367 | s04-main | `44ab8aa0dc0dd356` | `44ab8aa0dc0dd356` | `44ab8aa0dc0dd356` | match |
| 1415 | 23.583 | s05-blue | `1fc88ab160965942` | `1fc88ab160965942` | `e30f5ee4c9bb01a3` | **MISMATCH** |
| 1531 | 25.517 | s05-blue | `b2c53142b6cbbd39` | `b2c53142b6cbbd39` | `6b7e0a1d48e29453` | **MISMATCH** |
| 2446 | 40.767 | s07-swim | `c654d1c26f96f7b3` | `c654d1c26f96f7b3` | `218c1c5718ac17aa` | **MISMATCH** |
| 2822 | 47.033 | s08-zero | `0b14c9bffaf25b54` | `0b14c9bffaf25b54` | `0b14c9bffaf25b54` | match |
| 2960 | 49.333 | s08-zero | `fccfe7d6013b4f73` | `fccfe7d6013b4f73` | `fccfe7d6013b4f73` | match |
| 2989 | 49.817 | s08-zero | `960049d612366533` | `960049d612366533` | `960049d612366533` | match |
| 3032 | 50.533 | s08-zero | `afb4c6719f574a97` | `afb4c6719f574a97` | `afb4c6719f574a97` | match |
| 3118 | 51.967 | s09-rest | `899243a7534092cf` | `899243a7534092cf` | `ae0849a326b7e17b` | **MISMATCH** |
| 3466 | 57.767 | s10-home | `c990f2fc7c4dbf6c` | `c990f2fc7c4dbf6c` | `c990f2fc7c4dbf6c` | match |
| 3487 | 58.117 | s10-home | `8986eaa7ce8a09d7` | `8986eaa7ce8a09d7` | `deddbd6e5e66de2a` | **MISMATCH** |
| 3535 | 58.917 | s10-home | `8ba55f9f6c40cc03` | `8ba55f9f6c40cc03` | `8ba55f9f6c40cc03` | match |
| 3737 | 62.283 | s10-home | `fe4e27ab9ba8e362` | `fe4e27ab9ba8e362` | `9801b3788aec0543` | **MISMATCH** |
| 3753 | 62.550 | s10-home | `f4f6e29a3087c421` | `f4f6e29a3087c421` | `992f5b62ee4019da` | **MISMATCH** |
| 3797 | 63.283 | s10-home | `f4f6e29a3087c421` | `f4f6e29a3087c421` | `992f5b62ee4019da` | **MISMATCH** |
| 3868 | 64.467 | s10-home | `f4f6e29a3087c421` | `f4f6e29a3087c421` | `992f5b62ee4019da` | **MISMATCH** |

**FAIL**: frames differ.
