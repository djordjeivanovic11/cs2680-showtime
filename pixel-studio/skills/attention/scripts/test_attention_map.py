import json
import os
import tempfile
import unittest

from attention_map import analyse, first_mentions, report

SCRIPT = """# Script: test

## Narration

[act:0 "Open"]
[b1] {a gauge} Why does this city sink?
[b2] {mud} The ground under Venice is soft mud.
[b3] {poles} Builders drove wooden poles into it. {pause 1s}
[b4] {long hold} Then they waited, and waited, and waited, and waited, and waited, and waited, and waited, and waited, and waited, and waited, and waited for a very long time indeed.
"""


def film(script=SCRIPT, timing=None):
    d = tempfile.mkdtemp()
    with open(os.path.join(d, "script.md"), "w") as f:
        f.write(script)
    if timing:
        os.makedirs(os.path.join(d, "audio"))
        with open(os.path.join(d, "audio", "timing.json"), "w") as f:
            json.dump(timing, f)
    return d


class AttentionMapTest(unittest.TestCase):
    def test_estimated_timeline_and_flags(self):
        r = analyse(film(), window=15, wpm=150)
        self.assertFalse(r["timed"])
        self.assertEqual(r["beats"], 4)
        self.assertEqual(r["questions"], 1)
        kinds = {k for k, _, _ in r["flags"]}
        self.assertIn("HOLD", kinds)  # b4 is ~13 s long
        self.assertNotIn("LATE-Q", kinds)  # the question is at 0:00

    def test_real_timing_wins(self):
        timing = {"duration": 40.0, "beats": {"b1": 0, "b2": 3, "b3": 6, "b4": 9}}
        r = analyse(film(timing=timing), window=10)
        self.assertTrue(r["timed"])
        holds = [m for k, _, m in r["flags"] if k == "HOLD"]
        self.assertTrue(any("b4 runs 31.0 s" in m for m in holds))

    def test_dry_stretch(self):
        long = " ".join(["Plain words go here."] * 120)
        s = "## Narration\n\n[b1] Is it?\n" + "".join(f"[b{i}] {long}\n" for i in range(2, 4))
        r = analyse(film(s), window=30)
        self.assertIn("DRY", {k for k, _, _ in r["flags"]})

    def test_first_mentions_split_lists_and_join_names(self):
        rows = [("b1", 0, 1, "It sits on the Adriatic Sea, next to Italy, Slovenia and Croatia."),
                ("b2", 1, 2, "Later, Italy again. The NATO jets came.")]
        news = first_mentions(rows)
        self.assertEqual(news[0], ["Adriatic Sea", "Italy", "Slovenia", "Croatia"])
        self.assertEqual(news[1], ["NATO"])

    def test_report_renders(self):
        text = report(analyse(film()))
        self.assertIn("# Attention map", text)
        self.assertIn("| time | beats |", text)


if __name__ == "__main__":
    unittest.main()
