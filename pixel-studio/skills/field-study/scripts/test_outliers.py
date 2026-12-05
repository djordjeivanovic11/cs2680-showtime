"""Offline tests for outliers.py. run: python3 -m unittest discover -s skills/field-study/scripts"""
import datetime, os, sys, tempfile, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import outliers as O

TODAY = datetime.date(2026, 11, 17)
HEAD = "account\tfollowers\tmedia_id\tposted_at\ttype\tviews\tlikes\tcomments\tcaption\tpermalink\tsource"


def row(acct, i, days, views, likes="", cap="x", extra=None):
    return dict(account=acct, followers="1000", media_id=str(i), posted_at=(TODAY - datetime.timedelta(days=days)).isoformat(),
                type="REEL", views=str(views), likes=str(likes), comments="", caption=cap, permalink=f"https://i/{i}", source="t",
                **(extra or {}))


class T(unittest.TestCase):
    def test_median_and_multiple(self):
        rows = [row("a", i, 10 + i, v) for i, v in enumerate([100, 100, 100, 100, 1000])]
        acc, posts = O.analyse(rows, today=TODAY)
        self.assertEqual(acc[0]["median"], 100)
        self.assertEqual(max(p["multiple"] for p in posts), 10)

    def test_young_unranked(self):
        rows = [row("a", i, 10 + i, 100) for i in range(5)] + [row("a", 9, 1, 5000)]
        acc, posts = O.analyse(rows, min_age=3, today=TODAY)
        young = [p for p in posts if p["young"]]
        self.assertEqual(len(young), 1)
        self.assertIsNone(young[0]["multiple"])
        self.assertEqual(acc[0]["median"], 100)

    def test_small_account(self):
        acc, posts = O.analyse([row("a", i, 10, 100) for i in range(4)], today=TODAY)
        self.assertFalse(acc[0]["ranked"])
        self.assertTrue(all(p["multiple"] is None for p in posts))
        self.assertIn("under 5 aged", O.render(acc, posts, 5))

    def test_hooks(self):
        h = O.hook_type
        self.assertEqual(h("What if you shrank to ant size?"), "what-if")
        self.assertEqual(h("Why can't you catch a dollar?"), "question")
        self.assertEqual(h("7 seconds is all it takes"), "number")
        self.assertEqual(h("Try this: count the dots"), "test")
        self.assertEqual(h("You've been told the sun is yellow"), "reversal")
        self.assertEqual(h("Wow so cool"), "other")
        self.assertEqual(h(""), "other")

    def test_empty_counts_fall_back_to_likes(self):
        rows = [row("a", i, 10 + i, "", likes=50 + i) for i in range(6)]
        acc, posts = O.analyse(rows, today=TODAY)
        self.assertEqual(acc[0]["measure"], "likes")
        self.assertTrue(acc[0]["ranked"])
        acc, posts = O.analyse([row("b", 1, 10, "", "")], today=TODAY)
        self.assertIsNone(posts[0]["value"])

    def test_own_optional_columns(self):
        rows = [row("me", i, 10 + i, 100, extra=dict(shares="5", reach="1000")) for i in range(5)]
        acc, posts = O.analyse(rows, today=TODAY)
        self.assertAlmostEqual(posts[0]["sends_per_reach"], 0.005)
        self.assertIn("sends/reach", O.render(acc, posts, 5, own=True))
        self.assertIn("0.005", O.render(acc, posts, 5, own=True))

    def test_cli(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "f.tsv")
            lines = [HEAD] + [f"a\t10\t{i}\t2026-10-{i + 1:02d}\tREEL\t{100 if i < 5 else 900}\t1\t0\tWhy x?\thttps://i/{i}\tt" for i in range(6)]
            open(p, "w").write("\n".join(lines) + "\n")
            out = os.path.join(d, "s.md")
            self.assertEqual(O.main([p, "--out", out, "--today", "2026-11-17"]), 0)
            txt = open(out).read()
            self.assertIn("Top outliers", txt)
            self.assertIn("Another channel's topics", txt)


if __name__ == "__main__":
    unittest.main()
