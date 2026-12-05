"""python3 -m unittest discover -s skills/virality/scripts"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cut_plan as C  # noqa: E402

SCRIPT = """# Script: Test

## Outline

- Loops: L1 "which year?" planted b3, closed b4

## Narration

[act:0 "Start"]
[b1] {a car · label: A CAR} Can you guess what killed this car? It was not the jokes.
[b2] {a map · label: MAP} But the map tells the story.
[b3] {a chart · label: SALES} In which year did people buy the most?
[b4] {the chart reveals 1987 · label: 1987} It was 1987, the year of the jokes.
[b5] {a factory} Then the factory ran short of parts.
"""


class CutPlanTest(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp())
        (self.d / "audio").mkdir()
        (self.d / "script.md").write_text(SCRIPT)
        timing = {"duration": 60.0, "beats": {"b1": 0, "b2": 12, "b3": 24, "b4": 36, "b5": 48},
                  "acts": {"act0": {"n": 0, "title": "Start", "beat": "b1", "t": 0}}}
        (self.d / "audio" / "timing.json").write_text(json.dumps(timing))

    def test_windows_respect_bounds_and_flag_context_leaning_starts(self):
        bs, acts, lp, _ = C.beats(self.d)
        self.assertEqual(lp, [{"text": lp[0]["text"], "planted": "b3", "closed": "b4"}])
        ws = C.windows(bs, lp, acts, 20, 30)
        self.assertTrue(all(20 <= w["duration"] <= 30 for w in ws))
        b2 = next(w for w in ws if w["beats"].startswith("b2-"))
        self.assertTrue(any("LEANS ON CONTEXT" in y for y in b2["why"]))
        loop = next(w for w in ws if w["beats"] == "b3-b4")
        self.assertTrue(any("plants and closes" in y for y in loop["why"]))
        cold = next(w for w in ws if w["beats"] == "b1-b2")
        self.assertGreater(cold["score"], b2["score"])

    def test_pick_is_non_overlapping_and_writes_files(self):
        out = self.d / "o"
        C.main([str(self.d), "--min", "20", "--max", "30", "--out", str(out)])
        chosen = json.loads((out / "candidates.json").read_text())
        for a, b in zip(chosen, chosen[1:]):
            self.assertLessEqual(a["end"], b["start"])
        self.assertIn("Rubric (fill in)", (out / "candidates.md").read_text())


if __name__ == "__main__":
    unittest.main()
