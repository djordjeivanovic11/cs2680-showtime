"""python3 -m unittest discover -s skills/attention/scripts"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hook_check as H  # noqa: E402

FILM = {"dir": "/nonexistent", "bpm": 120, "question": "why can't you catch a falling dollar?", "title": "", "beats": []}
GOOD = {"id": "b1", "beats": 4, "plate": ["why can't you catch", "a falling *dollar*?"], "say": "Have a friend hold a dollar by the top.",
        "scene": "frame one: a friend's hand pinches a bill that wobbles between your fingers; at the square's pop the bill drops",
        "sayAt": 0.5}
REST = [{"id": "b2", "beats": 4, "plate": [], "say": "", "scene": "cut to a clock"}]


def run(op, chosen=True):
    r = H.check_opening(FILM, op, REST, chosen)
    return r, {c["check"]: c["level"] for c in r["checks"]}


class Checks(unittest.TestCase):
    def test_good_opening_passes(self):
        r, lv = run(GOOD)
        self.assertEqual(r["status"], "WARN" if "WARN" in lv.values() else "PASS", r)
        self.assertNotEqual(r["status"], "FAIL")

    def test_vague_opening_fails_specificity_and_topic(self):
        r, lv = run({"id": "x", "beats": 4, "plate": ["something amazing", "is about to happen"], "say": "Wait for this crazy thing.", "scene": ""})
        self.assertEqual(lv["specificity"], "FAIL")
        self.assertEqual(lv["topic"], "FAIL")
        self.assertEqual(r["status"], "FAIL")

    def test_banned_openers(self):
        for line in ["Did you know a dollar falls?", "Welcome back to the dollar test", "Let's catch a dollar", "Ever wondered about a dollar?"]:
            r, lv = run({**GOOD, "say": line})
            self.assertEqual(lv["banned opener"], "FAIL", line)

    def test_so_much_is_not_banned(self):
        r, lv = run({**GOOD, "plate": ["why do dollars", "fall so *much*?"], "say": "A dollar falls."})
        self.assertEqual(lv["banned opener"], "PASS")

    def test_plate_words(self):
        _, lv = run({**GOOD, "plate": ["one two three four five", "six seven eight nine ten dollar?"]})
        self.assertEqual(lv["plate words"], "FAIL")
        _, lv = run({**GOOD, "plate": ["one two three four", "five six *dollar*?"]})
        self.assertEqual(lv["plate words"], "PASS")

    def test_question_needed(self):
        _, lv = run({**GOOD, "plate": ["a falling *dollar*"], "say": "A dollar falls fast."})
        self.assertEqual(lv["question"], "FAIL")

    def test_motion_warns_not_fails(self):
        r, lv = run({**GOOD, "scene": "a calm bill on a table"})
        self.assertEqual(lv["motion"], "WARN")
        self.assertNotEqual(r["status"], "FAIL")

    def test_digit_counts_as_specific(self):
        _, lv = run({**GOOD, "plate": ["*372* days?"], "say": ""})
        self.assertEqual(lv["specificity"], "PASS")

    def test_topic_words_from_question(self):
        self.assertIn("dollar", H.topic_words(FILM))


@unittest.skipUnless(shutil.which("node"), "node needed to import short.js")
class EndToEnd(unittest.TestCase):
    def make(self, body):
        d = tempfile.mkdtemp()
        Path(d, "short.js").write_text(body)
        return d

    def test_openings_export_and_exit_code(self):
        d = self.make("""export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["something", "amazing?"], say: "Wow.", scene: "" },
  { id: "o2", beats: 4, plate: ["why do cats", "purr?"], say: "Listen to a cat.", scene: "frame one: a cat purrs; cut to a throat" },
];
export const BEATS = [{ id: "b1", beats: 4, plate: ["why do cats", "purr at *25* hertz?"], say: "A cat purrs.", scene: "frame one: a cat purrs; cut to a throat" }];
export default { title: "why do cats purr?", question: "why do cats purr?", bpm: 120, beats: BEATS };
""")
        r = subprocess.run([sys.executable, "-I", str(Path(__file__).parent / "hook_check.py"), d, "--json"], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        out = json.loads(r.stdout)
        self.assertEqual([o["status"] for o in out["openings"]][1], "FAIL")
        self.assertNotEqual(out["chosen_status"], "FAIL")

    def test_failing_chosen_exits_1(self):
        d = self.make("""export const BEATS = [{ id: "b1", beats: 4, plate: ["something amazing"], say: "Did you know?", scene: "" }];
export default { title: "why do cats purr?", bpm: 120, beats: BEATS };""")
        r = subprocess.run([sys.executable, "-I", str(Path(__file__).parent / "hook_check.py"), d], capture_output=True, text=True)
        self.assertEqual(r.returncode, 1)
        self.assertIn("FAIL", r.stdout)


if __name__ == "__main__":
    unittest.main()
