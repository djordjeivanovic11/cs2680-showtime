"""Tests for tells.py. Run: python3 -m unittest discover -s skills/human-voice/scripts"""
import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(__file__))
from tells import kind_for, scan, shorts_text  # noqa: E402

HEAD = "# Script: test\n\n## Narration\n\n"

# A metronome: the rhythm an audit of past scripts measured (short lines, stamps, self-answered questions).
METRONOME = HEAD + """[act:0 "The door"]
[b1] {a chip and a door} Memory has a door. Every token goes through it. Every token. Every time.
[b2] {the door narrows} So what limits the speed? The door. Not the shelf. The door.
[b3] {label: BANDWIDTH} How fast it pours is called bandwidth. That's it. That's the whole trick.
[b4] {the calculators wait} So what are the calculators doing? Mostly waiting. Waiting for the door.
[b5] {a second chip} Will a bigger shelf help? No. A bigger shelf just sits there.
[b6] {two chips side by side} Room decides what can run. Speed decides how fast it writes.

[act:1 "The trick"]
[b7] {the model weights} Here's the trick. The numbers are the same for everyone. So why not share them?
[b8] {several requests} Pour once. Write for many. That's called batching. Simple as that.
[b9] {the calculators busy} Now the calculators work. Now the door is worth it. Now it pays.
[b10] {the end card} So does batching fix everything? No. It fixes the waiting. Not the door.
"""

# The same facts, spoken the way a person explains them.
HUMAN = HEAD + """[act:0 "The door"]
[b1] {a chip and a door} Every word a chatbot writes starts with a trip through memory, because the model's numbers live there and the chip has to read all of them again for each new word.[c1]
[b2] {the door narrows} You'd expect the size of the memory to matter most, and for a big model that doesn't fit, it does.[c2] {pause 1.5s}
[b3] {label: BANDWIDTH} But once the model fits, what sets the speed is how many bytes the memory can send to the chip each second, which engineers call bandwidth.[c3]
[b4] {the calculators wait} While those bytes arrive, the calculators on the chip have nothing to do, and on a single chat they spend most of their time waiting.[c4]

[act:1 "Sharing the trip"]
[b5] {the model weights} There's a way out, and it comes from something the model's numbers don't care about, which is who asked the question.[c5]
[b6] {several requests} The chip can read the numbers once and use them for the next word of several people's chats at the same time.[c6] {pause 1s}
[b7] {the calculators busy} The trip through memory costs the same, but now it feeds eight answers instead of one, so the calculators finally have work.[c7]
[b8] {the end card} It doesn't make memory any faster, and a chat on its own still waits, but a busy data center gets far more out of every trip.[c8]
"""


def rules(issues, level=None):
    return [i["rule"] for i in issues if level is None or i["level"] == level]


class RhythmTest(unittest.TestCase):
    def test_metronome_fails_on_rhythm_questions_and_moves(self):
        metrics, issues = scan(METRONOME)
        errors = " | ".join(rules(issues, "ERROR"))
        self.assertLess(metrics["mean sentence length"], 9.5)
        for expected in ("mean sentence length", "3 words or fewer", "run of", "self-answered", "set-piece contrast", "cluster", "\"That's the whole trick.\""):
            self.assertIn(expected.lower(), errors.lower(), f"missing {expected}: {errors}")

    def test_human_version_is_clean(self):
        metrics, issues = scan(HUMAN)
        self.assertEqual(rules(issues, "ERROR"), [])
        self.assertGreaterEqual(metrics["mean sentence length"], 15)

    def test_pause_before_answer_is_not_self_answered(self):
        q = HEAD + "[b1] {x} " + " ".join(
            "Why would a chip wait for its memory when it has work to do? {pause 1.5s} Because the numbers it needs are still on their way from the memory chips."
            for _ in range(6))
        metrics, _ = scan(q)
        self.assertEqual(metrics["self-answered questions per minute"], 0)


class MovesTest(unittest.TestCase):
    def test_disguised_contrast_is_counted(self):
        text = HEAD + "[b1] {x} " + " ".join([
            "It's a ceiling, not a speed.",
            "It doesn't pick the answer. It picks the next token.",
            "That's one team's test, not a promise for every request that anyone sends.",
            "You wanted help, not more work from the machine on the desk.",
        ] * 2)
        _, issues = scan(text)
        self.assertTrue(any("contrast" in r for r in rules(issues)), rules(issues))

    def test_one_contrast_in_a_long_film_is_allowed(self):
        text = HUMAN.replace("it does.[c2]", "it does, at first.[c2] It isn't the size that matters. It's the speed of the door between them.")
        _, issues = scan(text)
        self.assertFalse(any("\"not X, Y\"" in r for r in rules(issues)), rules(issues))

    def test_zero_allowance_phrases(self):
        text = HUMAN.replace("There's a way out,", "But here's where it gets interesting. Let that sink in. There's a way out,")
        errors = rules(scan(text)[1], "ERROR")
        self.assertTrue(any("where it gets interesting" in r for r in errors), errors)

    def test_cluster_in_one_beat(self):
        text = HUMAN.replace(
            "[b5] {the model weights} There's a way out,",
            "[b5] {the model weights} Here's the thing. Picture a quietly waiting chip. Isn't that wild? There's a way out,")
        errors = rules(scan(text)[1], "ERROR")
        self.assertTrue(any(r.startswith("cluster") for r in errors), errors)


class InputsTest(unittest.TestCase):
    def test_shorts_plan_reads_the_quoted_script(self):
        raw = '- **Proposed spoken script:** "Can an AI get a higher score and do a worse job? Our request asks for a short note."\n- **Description:** "not spoken at all, this is the description text"'
        self.assertIn("higher score", shorts_text(raw))
        self.assertNotIn("description text", shorts_text(raw))
        self.assertEqual(kind_for("films/x/y/shorts.md"), "shorts")
        self.assertEqual(kind_for("films/x/y/script.md"), "script")

    def test_cli_exit_codes_and_hook_mode(self):
        here = os.path.dirname(__file__)
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "script.md")
            with open(p, "w") as f:
                f.write(METRONOME)
            bad = subprocess.run([sys.executable, os.path.join(here, "tells.py"), p], capture_output=True, text=True)
            self.assertEqual(bad.returncode, 1)
            hook = subprocess.run([sys.executable, os.path.join(here, "tells.py"), p, "--hook"], capture_output=True, text=True)
            self.assertEqual(hook.returncode, 0)
            self.assertIn("Human-voice tell scan", hook.stdout)
            with open(p, "w") as f:
                f.write(HUMAN)
            good = subprocess.run([sys.executable, os.path.join(here, "tells.py"), p, "--hook"], capture_output=True, text=True)
            self.assertEqual(good.stdout.strip(), "")

    def test_short_plates(self):
        here = os.path.dirname(__file__)
        js = 'export default { beats: [{ id: "b1", plate: ["why can\'t you", "catch a *dollar*?"] },' \
             ' { id: "b2", plate: ["delve into a rich tapestry"] }] };'
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "short.js")
            with open(p, "w") as f:
                f.write(js)
            r = subprocess.run([sys.executable, os.path.join(here, "tells.py"), p], capture_output=True, text=True)
            self.assertEqual(r.returncode, 1)
            self.assertIn("plates: 2", r.stdout)
            self.assertIn("delve", r.stdout)
            self.assertNotIn("mean sentence length", r.stdout)


if __name__ == "__main__":
    unittest.main()
