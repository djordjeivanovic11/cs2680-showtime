# Determinism: pistol-shrimp

Frames chosen by seeded RNG (seed 2680) from 4408. SHA-256 of the 360x640 RGBA frame (first 16 hex shown).
A = Node main thread (in order) · B = fresh worker thread (reverse order) · C = Chromium 140.0.7339.186 via toolkits/pixel-space/preview.

| frame | t (s) | sequences | A | B | C | result |
|---|---|---|---|---|---|---|
| 210 | 3.500 | s01-open | `7bd4342fac28b8a4` | `7bd4342fac28b8a4` | `7bd4342fac28b8a4` | match |
| 328 | 5.467 | s01-open | `6ebbdba3fd3a0a3f` | `6ebbdba3fd3a0a3f` | `6ebbdba3fd3a0a3f` | match |
| 643 | 10.717 | s02-reef | `e324bfbbc6c2f9b7` | `e324bfbbc6c2f9b7` | `e324bfbbc6c2f9b7` | match |
| 813 | 13.550 | s02-reef | `2b02d8657e5d97fc` | `2b02d8657e5d97fc` | `2b02d8657e5d97fc` | match |
| 1293 | 21.550 | s03-claw | `c2e49307bf1a6ff5` | `c2e49307bf1a6ff5` | `c2e49307bf1a6ff5` | match |
| 1575 | 26.250 | s04-jet | `c8a5bd806bf90d17` | `c8a5bd806bf90d17` | `c8a5bd806bf90d17` | match |
| 1704 | 28.400 | s04-jet | `82c2890ba557b266` | `82c2890ba557b266` | `82c2890ba557b266` | match |
| 2722 | 45.367 | s06-flash | `55b36c4a12ead00d` | `55b36c4a12ead00d` | `55b36c4a12ead00d` | match |
| 3142 | 52.367 | s08-compare | `2a1c5a1ca18e4d73` | `2a1c5a1ca18e4d73` | `2a1c5a1ca18e4d73` | match |
| 3295 | 54.917 | s08-compare | `08e8fc1dac05857d` | `08e8fc1dac05857d` | `08e8fc1dac05857d` | match |
| 3327 | 55.450 | s08-compare | `a3d7c1563f211e46` | `a3d7c1563f211e46` | `a3d7c1563f211e46` | match |
| 3375 | 56.250 | s08-compare | `cc9e0d4484480061` | `cc9e0d4484480061` | `cc9e0d4484480061` | match |
| 3470 | 57.833 | s08-compare | `9f779e32fba6521a` | `9f779e32fba6521a` | `9f779e32fba6521a` | match |
| 3858 | 64.300 | s09-sun | `42c369b3878ff99a` | `42c369b3878ff99a` | `42c369b3878ff99a` | match |
| 3881 | 64.683 | s09-sun | `c83483afaf4d7b4f` | `c83483afaf4d7b4f` | `c83483afaf4d7b4f` | match |
| 3935 | 65.583 | s09-sun | `4abf045b3ebd6e19` | `4abf045b3ebd6e19` | `4abf045b3ebd6e19` | match |
| 4160 | 69.333 | s10-loop | `2070d14ddb83ec62` | `2070d14ddb83ec62` | `2070d14ddb83ec62` | match |
| 4178 | 69.633 | s10-loop | `3c45e3cb23d78ad4` | `3c45e3cb23d78ad4` | `3c45e3cb23d78ad4` | match |
| 4227 | 70.450 | s10-loop | `c75194e8979045c3` | `c75194e8979045c3` | `c75194e8979045c3` | match |
| 4305 | 71.750 | s10-loop | `c75194e8979045c3` | `c75194e8979045c3` | `c75194e8979045c3` | match |

**PASS**: identical pixels in every run and in the browser preview.
