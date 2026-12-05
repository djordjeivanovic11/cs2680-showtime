"""python3 -m unittest discover -s skills/virality/instagram/scripts"""
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import caption_check as C  # noqa: E402


def film(publish, question="why do cats purr?"):
    d = Path(tempfile.mkdtemp())
    (d / "publish.md").write_text(publish)
    (d / "short.js").write_text(f'export default {{ title: "{question}", question: "{question}", bpm: 120, beats: [] }};')
    return str(d)


def lv(r):
    return {c["check"]: c["level"] for c in r["checks"]}


GOOD = """# Publish drafts: why do cats purr?

## Instagram Reels

Cover: `out/covers/instagram.png`

why do cats purr? a cat's purr runs at about 25 hertz, the same range that helps bones heal.
source: von muggenthaler, 2001

#cats #purr #animalfacts #science

## TikTok

other text
"""


class Caption(unittest.TestCase):
    def test_good_passes(self):
        r = C.analyse(film(GOOD))
        self.assertEqual(r["status"], "PASS", r)

    def test_topic_missing_fails(self):
        r = C.analyse(film(GOOD.replace("why do cats purr?", "a rumble you can feel").replace("a cat's purr", "a rumble").replace("#cats #purr", "#cats")))
        self.assertEqual(lv(r)["topic noun"], "FAIL")

    def test_too_many_hashtags(self):
        r = C.analyse(film(GOOD.replace("#cats #purr #animalfacts #science", "#cats #a #b #c #d #e")))
        self.assertEqual(lv(r)["hashtags"], "FAIL")

    def test_first_hashtag_warns(self):
        r = C.analyse(film(GOOD.replace("#cats #purr", "#science #cats")))
        self.assertEqual(lv(r)["first hashtag"], "WARN")
        self.assertEqual(r["status"], "WARN")

    def test_link_bait_ai(self):
        r = C.analyse(film(GOOD.replace("source:", "link in bio, comment below, tag a friend. see whyarcade.com. made with AI. source:")))
        l = lv(r)
        self.assertEqual((l["links"], l["bait or CTA"], l["AI"]), ("FAIL", "FAIL", "FAIL"))
        self.assertEqual(r["status"], "FAIL")

    def test_ai_as_topic_only_warns(self):
        r = C.analyse(film(GOOD.replace("cats purr", "ai answer").replace("a cat's purr", "an AI answer"), question="how much power does one ai answer use?"))
        self.assertEqual(lv(r)["AI"], "WARN")

    def test_long_first_line_warns(self):
        long_line = "why do cats purr " + "and keep going without ever stopping " * 5
        r = C.analyse(film(GOOD.replace("why do cats purr? a cat's purr runs at about 25 hertz, the same range that helps bones heal.", long_line)))
        self.assertEqual(lv(r)["reads complete"], "WARN")

    def test_missing_section_is_warn(self):
        r = C.analyse(film("# Publish drafts: x\n\nnothing\n"))
        self.assertEqual(r["status"], "WARN")

    def test_plain_text_file(self):
        f = Path(tempfile.mkdtemp()) / "caption.txt"
        f.write_text("why do cats purr? about 25 hertz.\n\n#cats #purr")
        r = C.analyse(str(f))
        self.assertIn(r["status"], ("PASS", "WARN"))


if __name__ == "__main__":
    unittest.main()
