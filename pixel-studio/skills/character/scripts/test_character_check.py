import os
import shutil
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import character_check as K  # noqa: E402

FLAT = ["The forest fell flat in one morning.", "Eighty million trees went down that day.",
        "The blast came from above the trees.", "Nobody found a single piece of it.",
        "The trees at the centre are still standing.", "Scientists still argue about the cause."]
ALIVE = ["Eighty million trees, flat, in one morning.", "Huh. The middle ones are still standing.",
         "A Tomsk scientist named Fast logged which way every one of them fell, tree after tree, for years.",
         "Not a great day to be a tree.", "I'd bet on rock.", "Why would the closest trees survive?"]


def sheet(lines, extra="", callback_last=False):
    rows = ""
    for i, l in enumerate(lines, 1):
        cb = ", callback: true" if callback_last and i == len(lines) else ""
        rows += f'  {{ id: "b{i}", beats: 4, plate: [], say: "{l}"{cb} }},\n'
    return "export const BEATS = [\n" + rows + "];\n" + extra


TAKE = 'export const CHARACTER = { take: "a blast that spared the trees under it is wonderful", bit: "the counter" };\n'


class CharacterCheck(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.chan = os.path.join(self.dir, "films", "chan")

    def tearDown(self):
        shutil.rmtree(self.dir)

    def film(self, slug, text):
        d = os.path.join(self.chan, slug)
        os.makedirs(d, exist_ok=True)
        p = os.path.join(d, "short.js")
        with open(p, "w") as f:
            f.write(text)
        return p

    def rules(self, path):
        return {r for _, r, _ in K.check(path)[0]}

    def test_flat_newsreader_is_flagged(self):
        r = self.rules(self.film("a", sheet(FLAT)))
        for rule in ("NO-TAKE", "NO-I", "NO-STANCE", "NO-REACTION", "ALL-DECLARATIVE"):
            self.assertIn(rule, r)

    def test_a_person_passes(self):
        r = self.rules(self.film("a", sheet(ALIVE, TAKE)))
        for rule in ("NO-TAKE", "NO-I", "NO-STANCE", "NO-REACTION", "ALL-DECLARATIVE", "EVEN-SHAPE", "NO-PERSON"):
            self.assertNotIn(rule, r)

    def test_too_much_first_person(self):
        lines = ["I love this.", "I'd bet on it.", "I think so.", "My guess is rock.", "I could read this all day.", "The trees fell flat in one morning."]
        self.assertIn("NO-I", self.rules(self.film("a", sheet(lines))))

    def test_same_line_across_films_is_an_error_unless_a_callback(self):
        self.film("other", sheet(FLAT[:2] + ["A new why every day."]))
        p = self.film("a", sheet(ALIVE + ["A new why every day."], TAKE))
        issues, _ = K.check(p)
        self.assertIn(("ERROR", "SAME-LINE"), {(l, r) for l, r, _ in issues})
        p = self.film("a", sheet(ALIVE + ["A new why every day."], TAKE, callback_last=True))
        self.assertNotIn("SAME-LINE", self.rules(p))

    def test_bit_repeat_against_the_last_film(self):
        self.film("other", sheet(FLAT, TAKE))
        p = self.film("a", sheet(ALIVE, TAKE))
        os.utime(os.path.join(self.chan, "other", "short.js"), (1e9, 1e9))
        self.assertIn("BIT-REPEAT", self.rules(p))

    def test_report_and_channel_stats(self):
        p = self.film("a", sheet(FLAT))
        self.film("b", sheet(ALIVE, TAKE))
        issues, m = K.check(p)
        self.assertIn("CHARACTER SCAN", K.report(p, issues, m, hook=True))
        self.assertIn("2 films", K.channel_stats(self.chan))


if __name__ == "__main__":
    unittest.main()
