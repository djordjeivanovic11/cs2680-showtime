"""Tests for policy_check.py on a throwaway catalogue (no network, no real films touched).
Run: python3 -m unittest discover -s skills/platform-policy/scripts
"""
import json, os, sys, tempfile, unittest
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import policy_check as P  # noqa: E402

BODY = ("The bridge at Mostar stood for four hundred and twenty seven years because its builders shaped the arch "
        "from local limestone that hardened as it aged and every summer young divers proved the river below was deep "
        "enough and the town grew around that single stone curve until a winter of shelling ended it in one afternoon "
        "and the people who rebuilt it pulled the original stones from the riverbed one by one ")
OTHER = ("Copper wire carries a signal because electrons nudge their neighbours down the line so the signal travels "
         "far faster than any single electron and engineers learned to amplify it every few kilometres with repeaters "
         "that turned a whisper into a shout before the next stretch of cable swallowed it again under the ocean ")


def script(text):
    return "# x\n\n## Narration\n\n[act:1 \"One\"]\n\n[b1] " + text + "\n"


def manifest(**over):
    d = {"film": "a", "channel": "chan", "kind": "publish",
         "video": {"path": "out/film.mp4", "sha256": "", "duration_s": 420.0},
         "snippet": {"title": "The Bridge That Came Back", "description": "Sources below.", "tags": ["bridge"]},
         "status": {"privacyStatus": "private", "selfDeclaredMadeForKids": False, "containsSyntheticMedia": False},
         "reasons": {"kids": "general audience", "disclosure": "non-realistic pixel art; background score"}}
    for k, v in over.items():
        d[k] = v
    return d


class PolicyCheck(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.old_root = P.ROOT
        P.ROOT = self.tmp.name
        self.a = self.film("chan", "a", BODY * 3)
        self.b = self.film("chan", "b", OTHER * 3)

    def tearDown(self):
        P.ROOT = self.old_root
        self.tmp.cleanup()

    def film(self, ch, slug, text):
        d = os.path.join(self.tmp.name, "films", ch, slug)
        os.makedirs(os.path.join(d, "publish", "social"))
        with open(os.path.join(d, "script.md"), "w") as f:
            f.write(script(text))
        return d

    def put(self, film, name, data):
        with open(os.path.join(film, "publish", name), "w") as f:
            json.dump(data, f)

    def run_all(self, film, today=date(2026, 11, 10)):
        rep = P.Report()
        gen = P.check_audio(rep, film)
        P.check_manifests(rep, film, gen)
        P.check_sameness(rep, film)
        P.check_cadence(rep, film)
        P.check_topics(rep, film)
        P.check_register(rep, today, 30)
        return rep

    def has(self, rep, level, rule):
        return any(i["level"] == level and rule in i["rule"] for i in rep.items)

    def test_clean_film_passes(self):
        self.put(self.a, "a.json", manifest())
        rep = self.run_all(self.a)
        self.assertEqual(rep.count("BLOCK"), 0, rep.items)

    def test_missing_kids_and_disclosure_reasons_block(self):
        self.put(self.a, "a.json", manifest(reasons={}))
        rep = self.run_all(self.a)
        self.assertTrue(self.has(rep, "BLOCK", "Y-KIDS"))
        self.assertTrue(self.has(rep, "BLOCK", "Y-DIS"))

    def test_receipts_and_approvals_are_not_manifests(self):
        self.put(self.a, "a.approval.json", {"kind": "publish", "status": {}})
        self.put(self.a, "public-release.receipt.json", {"kind": "publish", "status": {}})
        rep = self.run_all(self.a)
        self.assertFalse(self.has(rep, "BLOCK", "Y-KIDS"))

    def test_copied_narration_blocks(self):
        dup = self.film("other", "c", BODY * 3)
        rep = self.run_all(dup)
        self.assertTrue(self.has(rep, "BLOCK", "Y-MON-1"), rep.items)

    def test_distinct_narration_does_not_flag(self):
        rep = self.run_all(self.b)
        self.assertFalse(any(i["rule"] == "Y-MON-1" and i["level"] != "INFO" for i in rep.items), rep.items)

    def test_bait_and_ai_credit_warn(self):
        sn = {"title": "Wait for it", "description": "Like and subscribe! Narrated with an AI voice.", "tags": []}
        self.put(self.a, "a.json", manifest(snippet=sn))
        rep = self.run_all(self.a)
        self.assertTrue(self.has(rep, "WARN", "X-BAIT"))
        self.assertTrue(self.has(rep, "WARN", "H-NOAI"))

    def test_social_label_rules(self):
        post = {"kind": "social-post", "account": "chan-instagram", "film": "films/chan/a",
                "video": {"path": "missing.mp4"}, "caption": "A bridge.", "hashtags": [],
                "disclosure": {"ai_label": False, "reason": "pixel art"}, "links_to": {}}
        self.put(self.a, os.path.join("social", "ig.json"), post)
        rep = self.run_all(self.a)
        self.assertTrue(self.has(rep, "WARN", "I-DIS"))
        self.assertTrue(self.has(rep, "WARN", "X-FUNNEL"))
        post["disclosure"] = {"ai_label": True}
        self.put(self.a, os.path.join("social", "ig.json"), post)
        self.assertTrue(self.has(self.run_all(self.a), "BLOCK", "X-DIS"))

    def test_long_short_blocks_and_cid_note(self):
        self.put(self.a, "short-one.json", manifest(video={"path": "shorts/one/out/film.mp4", "duration_s": 200.0}))
        self.assertTrue(self.has(self.run_all(self.a), "BLOCK", "Y-SHORT-LEN"))
        self.put(self.a, "short-one.json", manifest(video={"path": "shorts/one/out/film.mp4", "duration_s": 75.0}))
        self.assertTrue(self.has(self.run_all(self.a), "INFO", "Y-SHORT-CID"))

    def test_cadence_warns(self):
        for i, day in enumerate([1, 2, 3, 4]):
            st = {"privacyStatus": "private", "publishAt": f"2026-12-0{day}T15:00:00Z",
                  "selfDeclaredMadeForKids": False, "containsSyntheticMedia": False}
            self.put(self.a, f"m{i}.json", manifest(status=st))
        self.assertTrue(self.has(self.run_all(self.a), "WARN", "H-CAD"))

    def short_film(self, ch, slug, captions):
        d = os.path.join(self.tmp.name, "films", ch, slug)
        os.makedirs(os.path.join(d, "publish", "social"))
        with open(os.path.join(d, "captions.md"), "w") as f:
            f.write(captions)
        return d

    def run_short(self, film, today=date(2026, 11, 10)):
        P.SHORT_MODE = True
        try:
            rep = P.Report()
            P.check_manifests(rep, film, False)
            P.check_sameness(rep, film)
            P.check_cadence(rep, film)
            P.check_topics(rep, film)
            return rep
        finally:
            P.SHORT_MODE = False

    def test_short_mode_is_detected_and_skips_the_funnel_warning(self):
        s1 = self.short_film("wa", "dollar", "why can't you catch a falling dollar\nthe fall takes 0.18 s and you need 0.25 s to react\n")
        self.assertTrue(P.is_short_film(s1))
        self.assertFalse(P.is_short_film(self.a))
        self.put(s1, "social/ig.json" if False else "x.json", {})
        os.makedirs(os.path.join(s1, "publish", "social"), exist_ok=True)
        with open(os.path.join(s1, "publish", "social", "ig.json"), "w") as f:
            json.dump({"kind": "social-post", "account": "why-arcade-instagram", "film": "films/wa/dollar", "title": "t", "caption": "c",
                       "video": {"path": "out/short.mp4"}, "disclosure": {"ai_label": True, "reason": "decided"}}, f)
        self.assertFalse(self.has(self.run_short(s1), "WARN", "X-FUNNEL"))

    def test_short_sameness_flags_near_duplicate_and_formula_openers(self):
        cap = "why owls turn their heads 270 degrees\nowls have fourteen neck bones and twice the blood vessels\n"
        self.short_film("wa", "owl", cap)
        twin = self.short_film("wa", "owl2", cap)
        self.assertTrue(self.has(self.run_short(twin), "BLOCK", "Y-MON-1"))
        other = self.short_film("wa", "dollar", "why owls turn their necks so far\nsomething else entirely about a dollar and reaction time in milliseconds\n")
        self.assertTrue(self.has(self.run_short(other), "WARN", "Y-MON-1"))

    def test_short_cadence_ramp(self):
        s1 = self.short_film("wa", "r", "why a thing happens in the world\nwith a number and a source here\n")
        for i in range(3):
            with open(os.path.join(s1, "publish", "social", f"p{i}.json"), "w") as f:
                json.dump({"kind": "social-post", "account": "why-arcade-tiktok", "schedule_at": f"2026-12-01T{12 + i * 3:02d}:00:00Z"}, f)
        self.assertTrue(self.has(self.run_short(s1), "WARN", "H-CAD"))   # 3 in week one, ramp says 2
        for i in range(13):
            with open(os.path.join(s1, "publish", "social", f"q{i}.json"), "w") as f:
                json.dump({"kind": "social-post", "account": "why-arcade-instagram", "schedule_at": f"2026-12-20T{8 + i:02d}:{i:02d}:00Z"}, f)
        self.assertTrue(self.has(self.run_short(s1), "BLOCK", "H-CAD"))

    def test_topics_flag_review(self):
        war = self.film("chan", "w", OTHER + " the war killed thousands and the bombing went on for weeks of war ")
        self.assertTrue(self.has(self.run_all(war), "WARN", "Y-ADS-SENS"))

    def test_register_staleness(self):
        self.assertFalse(self.has(self.run_all(self.b), "WARN", "-"))
        rep = self.run_all(self.b, today=date(2027, 3, 1))
        self.assertTrue(any(i["area"] == "register" and i["level"] == "WARN" for i in rep.items))

    def test_every_rule_id_used_is_in_the_register(self):
        reg = open(P.REGISTER, encoding="utf-8").read()
        ids = {"Y-KIDS", "Y-DIS", "Y-SHORT-LEN", "Y-SHORT-CID", "X-DIS", "I-DIS", "X-BAIT", "H-NOAI", "X-FUNNEL",
               "T-MON-1", "I-REC-LEN", "X-RIGHTS", "Y-MON-1", "H-CAD"}
        for _, (_, rules) in P.TOPICS.items():
            ids |= {r.strip() for r in rules.split(",")}
        for rid in sorted(ids):
            self.assertIn(f"### {rid} ", reg, f"{rid} missing from register.md")


if __name__ == "__main__":
    unittest.main()
