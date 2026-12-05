# Determinism: ocean-depth

Frames chosen by seeded RNG (seed 2680) from 4160. SHA-256 of the 360x640 RGBA frame (first 16 hex shown).
A = Node main thread (in order) · B = fresh worker thread (reverse order) · C = Chromium 140.0.7339.186 via toolkits/pixel-space/preview.

| frame | t (s) | sequences | A | B | C | result |
|---|---|---|---|---|---|---|
| 198 | 3.300 | s01-open | `848de54eef67c098` | `848de54eef67c098` | `848de54eef67c098` | match |
| 309 | 5.150 | s01-open | `810aaad64598f8bd` | `810aaad64598f8bd` | `810aaad64598f8bd` | match |
| 606 | 10.100 | s03-dark | `55a56e2ace41e581` | `55a56e2ace41e581` | `55a56e2ace41e581` | match |
| 768 | 12.800 | s03-dark | `09caabbfb4065b82` | `09caabbfb4065b82` | `09caabbfb4065b82` | match |
| 1220 | 20.333 | s04-everest | `e9e5ad697925a76b` | `e9e5ad697925a76b` | `e9e5ad697925a76b` | match |
| 1487 | 24.783 | s05-whale | `bdada97859d5eaa8` | `bdada97859d5eaa8` | `bdada97859d5eaa8` | match |
| 1608 | 26.800 | s05-whale | `02ed4fdd6406fbcd` | `02ed4fdd6406fbcd` | `02ed4fdd6406fbcd` | match |
| 2569 | 42.817 | s08-deepest | `d8fe41aac5ae4291` | `d8fe41aac5ae4291` | `d8fe41aac5ae4291` | match |
| 2965 | 49.417 | s09-seen | `ec713045eaae7a1f` | `ec713045eaae7a1f` | `ec713045eaae7a1f` | match |
| 3110 | 51.833 | s09-seen | `a185169a34072ea9` | `a185169a34072ea9` | `a185169a34072ea9` | match |
| 3139 | 52.317 | s09-seen | `e1b43f55ca1661ac` | `e1b43f55ca1661ac` | `e1b43f55ca1661ac` | match |
| 3185 | 53.083 | s09-seen | `a766764dbbe87cc1` | `a766764dbbe87cc1` | `a766764dbbe87cc1` | match |
| 3275 | 54.583 | s09-seen | `7edb955de2feed12` | `7edb955de2feed12` | `7edb955de2feed12` | match |
| 3641 | 60.683 | s10-rest | `4fe82da50cdca44f` | `4fe82da50cdca44f` | `4fe82da50cdca44f` | match |
| 3663 | 61.050 | s10-rest | `90ee909c32953ce9` | `90ee909c32953ce9` | `90ee909c32953ce9` | match |
| 3713 | 61.883 | s10-rest | `871286b72ee663a5` | `871286b72ee663a5` | `871286b72ee663a5` | match |
| 3942 | 65.700 | s11-loop | `44681e7f6ce7ba7a` | `44681e7f6ce7ba7a` | `44681e7f6ce7ba7a` | match |
| 3943 | 65.717 | s11-loop | `f11020e3ca7e0d5a` | `f11020e3ca7e0d5a` | `f11020e3ca7e0d5a` | match |
| 3989 | 66.483 | s11-loop | `9735988a1b86923b` | `9735988a1b86923b` | `9735988a1b86923b` | match |
| 4063 | 67.717 | s11-loop | `9735988a1b86923b` | `9735988a1b86923b` | `9735988a1b86923b` | match |

**PASS**: identical pixels in every run and in the browser preview.
