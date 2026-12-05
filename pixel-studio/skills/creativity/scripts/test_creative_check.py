import os
import shutil
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import creative_check as C  # noqa: E402
import shortjs  # noqa: E402


def sheet(beats, extra=""):
    rows = "".join(
        f'  {{ id: "b{i}", beats: 4, plate: [{plate!r}], say: "line {i}", {flags} }},\n'.replace("'", '"')
        for i, (plate, flags) in enumerate(beats, 1)
    )
    return "export const BEATS = [\n" + rows + "];\n" + extra


SKEL = [("why this", "reveal: true"), ("", "turn: true"), ("", "reveal: true"), ("", "turn: true"),
        ("", "answer: true"), ("", "follow: true"), ("", "turn: true"), ("", "reveal: true")]


class CreativeCheck(unittest.TestCase):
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
        return {r for _, r, _ in C.check(path)[0]}

    def test_reader_reads_beats_flags_and_exports(self):
        p = self.film("a", sheet(SKEL, 'export const CHOICES = { default: "x", cut: "the dig" };\n'))
        b = shortjs.beats(p)
        self.assertEqual(len(b), 8)
        self.assertEqual(b[0]["plate"], "why this")
        self.assertIn("answer", b[4]["flags"])
        self.assertEqual(shortjs.export_fields(p, "CHOICES")["cut"], "the dig")
        self.assertEqual(C.flag_string(b), "rtrtAFtr")

    def test_no_choices_and_partial_choices(self):
        p = self.film("a", sheet(SKEL))
        self.assertIn("NO-CHOICES", self.rules(p))
        p = self.film("a", sheet(SKEL, 'export const CHOICES = { default: "x", cut: "" };\n'))
        r = self.rules(p)
        self.assertIn("NO-CHOICES", r)
        self.assertIn("NO-CUT", r)

    def test_full_choices_pass(self):
        full = "export const CHOICES = { " + ", ".join(f'{k}: "a {k}"' for k in C.CHOICE_FIELDS) + " };\n"
        p = self.film("a", sheet(SKEL, full))
        self.assertNotIn("NO-CHOICES", self.rules(p))

    def test_same_skeleton_against_another_film(self):
        self.film("other", sheet(SKEL))
        p = self.film("a", sheet(SKEL))
        self.assertIn("SAME-SKELETON", self.rules(p))

    def test_unflagged_old_films_are_not_skeletons(self):
        self.film("old", sheet([("why", "")] * 8))
        p = self.film("a", sheet([("why", "")] * 8))
        self.assertNotIn("SAME-SKELETON", self.rules(p))

    def test_same_opener_needs_five_of_the_last_ten(self):
        for i in range(5):
            self.film(f"o{i}", sheet([("why does it", "")]))
        p = self.film("a", sheet([("why is it", "")]))
        self.assertIn("SAME-OPENER", self.rules(p))

    def test_near_openings_and_stock_comparison(self):
        opens = "export const OPENINGS = [\n" + "".join(
            f'  {{ id: "o{i}", scene: "the forest {w} at dawn" }},\n' for i, w in enumerate(["burns", "falls", "shakes", "glows", "waits"])
        ) + "];\n"
        p = self.film("a", sheet([("how far", 'say: "", reveal: true')], opens).replace('say: "line 1", say: "", ', 'say: "as long as three football fields", '))
        r = self.rules(p)
        self.assertIn("NEAR-OPENINGS", r)
        self.assertIn("STOCK-COMPARISON", r)


if __name__ == "__main__":
    unittest.main()
