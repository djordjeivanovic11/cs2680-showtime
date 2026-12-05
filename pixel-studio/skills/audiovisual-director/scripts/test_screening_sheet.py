import json
import os
import tempfile
import unittest

import screening_sheet as ss

SCRIPT = """# Script: Synthetic

## Outline
- not parsed

## Narration

[act:0 "One"]
[b1] {a red ball rolls in} The ball rolls.[c1]
[b2] {the ball stops} It stops. {pause 1.5s}
[act:1 "Two"]
[b3] {a long still diagram} The next part is long.
[b3a] {a label appears} A late beat.
[b4] {the end card} Done.
"""

ATTENTION = """# Attention map

## Flags

- **HOLD** 0:20: b3 runs 9.0 s with no new beat
- **DENSE** 1:30: 1:30-1:45: 3 numbers
"""


def make_film(root, with_attention=True):
    os.makedirs(os.path.join(root, "audio"))
    os.makedirs(os.path.join(root, "narration"))
    with open(os.path.join(root, "script.md"), "w") as f:
        f.write(SCRIPT)
    timing = {"duration": 130.0,
              "beats": {"b1": 1.0, "b2": 5.0, "b3": 20.0, "b3a": 29.0, "b4": 100.0}}
    with open(os.path.join(root, "audio", "timing.json"), "w") as f:
        json.dump(timing, f)
    if with_attention:
        with open(os.path.join(root, "narration", "attention.md"), "w") as f:
            f.write(ATTENTION)


class ParseTests(unittest.TestCase):
    def test_parse_script_beats_and_acts(self):
        ev = ss.parse_script(SCRIPT)
        beats = [e for e in ev if e[0] == "beat"]
        self.assertEqual([b[1] for b in beats], ["1", "2", "3", "3a", "4"])
        self.assertEqual(beats[0][3], "The ball rolls.")
        self.assertEqual(beats[0][2], "a red ball rolls in")
        self.assertEqual(beats[1][4], 1.5)
        self.assertEqual([e for e in ev if e[0] == "act"][1][2], "Two")

    def test_parse_attention(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "a.md")
            open(p, "w").write(ATTENTION)
            flags = ss.parse_attention(p)
        self.assertEqual(flags[0][0], "HOLD")
        self.assertEqual(flags[0][2], ["3"])
        self.assertEqual(flags[1][3], (90, 105))

    def test_missing_attention_is_empty(self):
        self.assertEqual(ss.parse_attention("/nonexistent/attention.md"), [])


class SheetTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.film = os.path.join(self.tmp.name, "film")
        make_film(self.film)

    def tearDown(self):
        self.tmp.cleanup()

    def rows(self):
        ev = ss.parse_script(SCRIPT)
        timing = json.load(open(os.path.join(self.film, "audio", "timing.json")))
        flags = ss.parse_attention(os.path.join(self.film, "narration", "attention.md"))
        return ss.build_rows(ev, timing, flags)

    def test_reasons(self):
        rows, dur = self.rows()
        by = {r["id"]: r for r in rows}
        self.assertEqual(dur, 130.0)
        self.assertIn("opening 60 s", by["b1"]["reasons"])
        self.assertTrue(any("act join" in x for x in by["b2"]["reasons"]))
        self.assertTrue(any("act join" in x for x in by["b3"]["reasons"]))
        self.assertIn("attention HOLD", by["b3"]["reasons"])
        self.assertIn("hold 9.0 s", by["b3"]["reasons"])
        self.assertIn("last minute", by["b4"]["reasons"])
        self.assertIn("hold 71.0 s", by["b3a"]["reasons"])
        self.assertFalse(any("act join" in x for x in by["b3a"]["reasons"]))
        self.assertEqual(by["b3"]["end"], 29.0)
        self.assertEqual(by["b4"]["end"], 130.0)

    def test_dense_flag_uses_time_window(self):
        rows, _ = self.rows()
        by = {r["id"]: r for r in rows}
        self.assertIn("attention DENSE", by["b4"]["reasons"])

    def test_write_sheet_is_deterministic_and_disclaims(self):
        rows, dur = self.rows()
        p1 = ss.write_sheet(self.film, "animatic", rows, dur, [1])
        first = open(p1).read()
        p2 = ss.write_sheet(self.film, "animatic", rows, dur, [1])
        self.assertEqual(first, open(p2).read())
        self.assertTrue(p1.endswith("review/animatic/screening-sheet.md"))
        self.assertIn("judges nothing", first)
        self.assertIn("| b1 | 0:01.0 | 0:05.0 | The ball rolls. | a red ball rolls in |", first)
        self.assertIn("{pause 1.5s}", first)

    def test_main_and_clips_skip_without_video(self):
        self.assertEqual(ss.main([self.film, "--gate", "final", "--clips"]), 0)
        self.assertTrue(os.path.exists(
            os.path.join(self.film, "review", "final", "screening-sheet.md")))
        self.assertFalse(os.path.exists(os.path.join(self.film, "out", "screening")))

    def test_estimated_timing_is_labelled(self):
        alt = os.path.join(self.film, "draft.json")
        json.dump({"synthetic": True, "duration": 130.0,
                   "beats": {"b1": 1.0, "b2": 5.0, "b3": 20.0, "b3a": 29.0, "b4": 100.0}},
                  open(alt, "w"))
        self.assertEqual(ss.main([self.film, "--gate", "draft", "--timing", alt]), 0)
        text = open(os.path.join(self.film, "review", "draft", "screening-sheet.md")).read()
        self.assertIn("TIMING IS ESTIMATED", text)

    def test_missing_timing_returns_error(self):
        os.remove(os.path.join(self.film, "audio", "timing.json"))
        self.assertEqual(ss.main([self.film]), 2)

    def test_interval_merge(self):
        rows, dur = self.rows()
        spans = ss.intervals(rows, 2.0, dur)
        self.assertTrue(all(a < b for a, b in spans))
        self.assertEqual(spans, sorted(spans))


class ShortFormTests(unittest.TestCase):
    def test_beatsheet_timing_without_script(self):
        saved = (ss.HOLD_LIMIT, ss.OPENING, ss.LAST)
        try:
            with tempfile.TemporaryDirectory() as root:
                os.makedirs(os.path.join(root, "audio"))
                timing = {"source": "beatsheet", "duration": 20.0, "beats": {"b1": 0.0, "b2": 2.0, "b3": 12.0},
                          "words": [{"w": "why", "chunk": "b1"}, {"w": "dollar?", "chunk": "b1"}, {"w": "6.5", "chunk": "b2"}]}
                with open(os.path.join(root, "audio", "timing.json"), "w") as f:
                    json.dump(timing, f)
                self.assertEqual(ss.main([root, "--gate", "t"]), 0)
                sheet = open(os.path.join(root, "review", "t", "screening-sheet.md")).read()
                self.assertIn("why dollar?", sheet)
                self.assertIn("hold 10.0 s", sheet)  # b2 holds 10 s, over the 3.5 s short limit
        finally:
            ss.HOLD_LIMIT, ss.OPENING, ss.LAST = saved


if __name__ == "__main__":
    unittest.main()
