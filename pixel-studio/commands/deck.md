---
description: Make a lit pixel-art PPTX deck on a topic or from source material (notes, slides, a chapter, a paper)
argument-hint: <topic or path to source material> [slug]
---

Make a pixel-art PPTX deck for: $ARGUMENTS

1. Load the `pixel-deck` skill, then `teaching`, `human-voice` and `editorial-director`.
2. Read the project profile (`.pixel-studio/profile.md`, else the plugin's `profiles/default.md`).
3. If the argument is a path, read that material first; it is the main source. Otherwise ask which
   course, chapter or source the deck should follow, unless the topic is a standard one with a
   standard reference.
4. Write the spine and the slide list, then `decks/<slug>/deck.js` (start from the plugin's
   `examples/os-virtual-memory/deck.js`), build with the skill's `deck.mjs`, look at every preview,
   fix, and run the checks in the skill.
5. Finish with the PPTX path, the contact sheet, and anything the reviewer could not explain.
