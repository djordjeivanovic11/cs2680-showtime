# Determinism: owl-head-270

Frames chosen by seeded RNG (seed 2680) from 4320. SHA-256 of the 360x640 RGBA frame (first 16 hex shown).
A = Node main thread (in order) · B = fresh worker thread (reverse order) · C = Chromium 140.0.7339.186 via toolkits/pixel-space/preview.

| frame | t (s) | sequences | A | B | C | result |
|---|---|---|---|---|---|---|
| 206 | 3.433 | s01-perch | `aa97ed6d2b6cd381` | `aa97ed6d2b6cd381` | `aa97ed6d2b6cd381` | match |
| 321 | 5.350 | s01-perch | `79893ab7acd32dae` | `79893ab7acd32dae` | `79893ab7acd32dae` | match |
| 630 | 10.500 | s02-eyes | `0b6697f3751436c9` | `0b6697f3751436c9` | `0b6697f3751436c9` | match |
| 797 | 13.283 | s02-eyes | `99acd6a680d74c4a` | `99acd6a680d74c4a` | `99acd6a680d74c4a` | match |
| 1267 | 21.117 | s02-eyes | `4ba178d77f8c848d` | `4ba178d77f8c848d` | `4ba178d77f8c848d` | match |
| 1544 | 25.733 | s03-bones | `ddb140246cc698aa` | `ddb140246cc698aa` | `ddb140246cc698aa` | match |
| 1670 | 27.833 | s03-bones | `2cbe55fbd6f8fe3e` | `2cbe55fbd6f8fe3e` | `2cbe55fbd6f8fe3e` | match |
| 2668 | 44.467 | s05-artery | `ad88897a78d6e7ea` | `ad88897a78d6e7ea` | `ad88897a78d6e7ea` | match |
| 3079 | 51.317 | s05-artery | `14e5d2e0a5d12426` | `14e5d2e0a5d12426` | `14e5d2e0a5d12426` | match |
| 3230 | 53.833 | s05-artery | `4babbf2c1d305750` | `4babbf2c1d305750` | `4babbf2c1d305750` | match |
| 3260 | 54.333 | s05-artery | `20b72c03cf9f7903` | `20b72c03cf9f7903` | `20b72c03cf9f7903` | match |
| 3308 | 55.133 | s05-artery | `01aa322fb5f308f5` | `01aa322fb5f308f5` | `01aa322fb5f308f5` | match |
| 3401 | 56.683 | s05-artery | `4707caa19fc4988a` | `4707caa19fc4988a` | `4707caa19fc4988a` | match |
| 3781 | 63.017 | s06-room | `787ccbe3cb24ed0d` | `787ccbe3cb24ed0d` | `787ccbe3cb24ed0d` | match |
| 3804 | 63.400 | s06-room | `3d23e602fb4b413c` | `3d23e602fb4b413c` | `3d23e602fb4b413c` | match |
| 3856 | 64.267 | s06-room | `8e1d8a8107110ff9` | `8e1d8a8107110ff9` | `8e1d8a8107110ff9` | match |
| 4094 | 68.233 | s06-room | `0f83157ed4fd3099` | `0f83157ed4fd3099` | `0f83157ed4fd3099` | match |
| 4095 | 68.250 | s06-room | `0f83157ed4fd3099` | `0f83157ed4fd3099` | `0f83157ed4fd3099` | match |
| 4143 | 69.050 | s06-room | `0f83157ed4fd3099` | `0f83157ed4fd3099` | `0f83157ed4fd3099` | match |
| 4219 | 70.317 | s06-room | `0f83157ed4fd3099` | `0f83157ed4fd3099` | `0f83157ed4fd3099` | match |

**PASS**: identical pixels in every run and in the browser preview.
