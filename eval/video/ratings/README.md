# Rating the picture test blind

For the owner. Rate before you open `../RESULTS.md`, the blog's picture-test section or its Figure 8: those name
the setups.

1. Watch each film in `blind/<id>.mp4` (muted copies; the ids are random). Each `<id>-sheet.png` shows eight stills.
2. In `sheet.csv`, score each film 1-5 (1 poor, 3 acceptable, 5 excellent) on:
   `looks_3d_pixel_art`, `shapes_anatomy`, `motion_camera`, `explains_question`, `would_post`.
3. Rank the films of each question in `rank_in_question` (1 = best; two repeats, so six films per question), and
   add any `notes`.
4. Then move the key into the repository, `mv ~/cs2680-private/video-key.csv key.csv`, and run
   `python3 -I eval/video/analyze_video.py`. It fills in the owner rows of `../RESULTS.md`.

The blinded MP4s and full-size stills in `blind/` are not in git (the films are about 200 MB each); `../make_blind.py`
makes them from `~/cs2680-video/`. JPEG copies of the contact sheets are in `sheets/`.

Files: `model_scores.csv` (the model rater, one film at a time), `model_ranks.csv` and `model_ranks_crop.csv`
(the side-by-side ranking by `../rank_model.py`, as rendered and with every film's bottom 360 px removed).
