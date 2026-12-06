# Ratings for the picture test

What is here, and how each file was made.

- `key.csv`: which random id is which run, question and setup. It was kept outside the repository while the films
  were being rated, and committed once the ratings were done.
- `sheets/<id>.jpg`: each film's contact sheet, eight stills from 5% to 93% of the film, the only thing the model
  judge saw. `sheets/tool-<name>.jpg` are the online tools' sheets, built the same way from `../tools/`.
- `model_scores.csv`: the model judge, one film at a time, 1-5 on four items (`../score_model.py`).
- `model_ranks.csv`, `model_ranks_crop.csv`: the model judge, the three films of each question and repeat side by
  side, two orders, as rendered and with every film's bottom 360 px removed (`../rank_model.py`; added after the
  one-at-a-time scores came back).
- `tool_scores.csv`, `tool_ranks.csv`: the online tools on the boomerang question, scored alone and ranked side by
  side with the three Claude Code boomerang films (`../score_tools.py`).
- `sheet.csv`: the blind rating sheet prepared for the owner. It stayed empty: the owner watched the films side by
  side with the setups named (`../compare.html`), and his view is reported as his opinion in the blog, not as blind
  scores. That is also why the owner rows of `../RESULTS.md` are empty.

The full-size films (about 200 MB each) and the blinded copies made by `../make_blind.py` are not in git.
