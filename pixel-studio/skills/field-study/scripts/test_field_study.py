"""Offline tests for the field-study scripts (no network): ids, overlap verdicts, comment kinds, punctuation check.
run: python3 -m unittest discover -s skills/field-study/scripts
"""
import json, os, subprocess, sys, tempfile, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import fs_common as C
import comments as CM
import measure as M

THEIRS = ("This is a three. It's sloppily written and rendered at an extremely low resolution of twenty eight by twenty eight "
          "pixels, but your brain has no trouble recognizing it as a three. And I want you to take a moment to appreciate how "
          "crazy it is that brains can do this so effortlessly.")


def field(tmp, text, vid="aaaaaaaaaaa"):
    d = os.path.join(tmp, "field", vid)
    os.makedirs(d)
    C.save(os.path.join(d, "transcript.json"), {"language": "en", "is_generated": False,
           "segments": [{"start": float(i * 3), "dur": 3.0, "text": s} for i, s in enumerate(text.split(". "))]})
    C.save(os.path.join(d, "meta.json"), {"title": "Test video", "channel": "Test", "duration": 30})
    return os.path.join(tmp, "field")


def script(tmp, spoken):
    p = os.path.join(tmp, "script.md")
    with open(p, "w") as f:
        f.write(f'# Script: test\n\n## Narration\n\n[act:1 "One"]\n\n[b1] {spoken}\n')
    return p


def overlap(sp, fd):
    r = subprocess.run([sys.executable, "-I", os.path.join(HERE, "overlap.py"), sp, fd, "--json", sp + ".json"],
                       capture_output=True, text=True)
    return r.returncode, json.load(open(sp + ".json"))


class ShortOverlap(unittest.TestCase):
    def test_plates_against_a_silent_shorts_plates(self):
        theirs = "a grain of salt is one million atoms wide so every crystal you taste holds a whole crowd of them"
        with tempfile.TemporaryDirectory() as t:
            fd = os.path.join(t, "field", "vid1")
            os.makedirs(fd)
            open(os.path.join(fd, "plates.txt"), "w").write("\n".join(theirs.split(" and ")) + "\n")
            sp = os.path.join(t, "short.js")
            open(sp, "w").write('export default { beats: [{ id: "b1", plate: ["a grain of salt is one million", "atoms wide so every crystal"] },'
                                ' { id: "b2", plate: ["you taste holds a whole crowd of them"] }] };')
            code, rep = overlap(sp, os.path.join(t, "field"))
            self.assertEqual(code, 1)
            self.assertEqual(rep["videos"][0]["verdict"], "ALARM")


class Ids(unittest.TestCase):
    def test_video_id(self):
        self.assertEqual(C.video_id("aircAruvnKk"), "aircAruvnKk")
        self.assertEqual(C.video_id("https://www.youtube.com/watch?v=aircAruvnKk&t=10"), "aircAruvnKk")
        self.assertEqual(C.video_id("https://youtu.be/aircAruvnKk"), "aircAruvnKk")
        self.assertEqual(C.video_id("https://www.youtube.com/shorts/aircAruvnKk"), "aircAruvnKk")
        self.assertIsNone(C.video_id("not a video"))


class Overlap(unittest.TestCase):
    def test_lifted_passage_is_alarm(self):
        with tempfile.TemporaryDirectory() as t:
            fd = field(t, THEIRS)
            code, rep = overlap(script(t, "Look at this. " + THEIRS), fd)
            self.assertEqual(code, 1)
            self.assertEqual(rep["videos"][0]["verdict"], "ALARM")
            self.assertGreaterEqual(max(r["words"] for r in rep["videos"][0]["runs"]), 12)

    def test_own_words_pass_and_stock_phrases_do_not_trip(self):
        with tempfile.TemporaryDirectory() as t:
            fd = field(t, THEIRS + " At the end of the day one of the most important things is practice.")
            ours = ("A handwritten digit is a grid of grey squares, seven hundred and eighty four of them. At the end of the day "
                    "one of the most surprising facts is how little the grid has to look like a perfect digit.")
            code, rep = overlap(script(t, ours), fd)
            self.assertEqual(code, 0)
            self.assertEqual(rep["videos"][0]["verdict"], "ok")


class Comments(unittest.TestCase):
    def test_kinds(self):
        self.assertIn("confusion", CM.kinds_of("I don't get why the weights change at all"))
        self.assertIn("question", CM.kinds_of("so the bias is just a number?"))
        self.assertIn("correction", CM.kinds_of("Actually that's wrong, it should be B_k not B_n"))
        self.assertIn("timestamp", CM.kinds_of("14:38 typo"))
        self.assertIn("request", CM.kinds_of("Can you make a video on transformers next?"))


class Punctuation(unittest.TestCase):
    def test_auto_captions_are_not_treated_as_sentences(self):
        self.assertFalse(M.punctuated("so this is a three and your brain has no trouble recognizing it " * 20))
        self.assertTrue(M.punctuated(THEIRS * 3))


if __name__ == "__main__":
    unittest.main()
