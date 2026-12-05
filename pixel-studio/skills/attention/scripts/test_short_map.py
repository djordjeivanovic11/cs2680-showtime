import json
import os
import tempfile
import unittest

from short_map import analyse, report


def film(beats, words, duration):
    d = tempfile.mkdtemp()
    os.makedirs(os.path.join(d, "audio"))
    with open(os.path.join(d, "audio", "timing.json"), "w") as f:
        json.dump({"source": "beatsheet", "duration": duration, "beats": beats, "words": words}, f)
    return d


class ShortMapTest(unittest.TestCase):
    def test_flags(self):
        w = lambda t, c: {"w": t, "start": 0, "chunk": c}
        d = film({"b1": 0, "b2": 5.0}, [w("why", "b1"), w("dollar", "b1"), w("fall", "b2")], 45)
        r = analyse(d)
        kinds = {k for k, _, _ in r["flags"]}
        self.assertIn("LATE-Q", kinds)
        self.assertIn("SLOW", kinds)
        self.assertNotIn("LENGTH", kinds)
        self.assertIn("# Short attention map", report(r))

    def test_clean(self):
        w = lambda t, c: {"w": t, "start": 0, "chunk": c}
        d = film({"b1": 0, "b2": 2.0}, [w("why?", "b1"), w("x", "b2")], 60)
        self.assertEqual(analyse(d)["flags"][0][0] if analyse(d)["flags"] else None, "SLOW")  # b2 holds 58 s


# ---- narration-era checks: REHOOK, ANSWER, PACE, FOLLOW (fixtures are a tiny films/ch/slug tree) ----

def tree(beats, lines, duration=60.0, plates=None, follow=None, target=None, pace=None, question="why do owls turn?",
         payoff=None, extra_films=()):
    """beats: [{id, start, plate, say, src?, turn?, answer?}]; lines: [(id, start, end, text)]. Returns the film dir."""
    root = tempfile.mkdtemp()
    film = os.path.join(root, "films", "ch", "slug")
    os.makedirs(os.path.join(film, "audio"))
    os.makedirs(os.path.join(root, "channels", "ch"))
    with open(os.path.join(root, "channels", "ch", "channel.yaml"), "w") as f:
        f.write("id: ch\n" + (f"narration: {{target_wps: [{target[0]}, {target[1]}]}}\n" if target else ""))
    words = []
    for b in beats:
        for w in b.get("plate", "").split():
            words.append({"w": w, "start": b["start"], "chunk": b["id"]})
    with open(os.path.join(film, "audio", "timing.json"), "w") as f:
        json.dump({"source": "beatsheet", "duration": duration, "beats": {b["id"]: b["start"] for b in beats}, "words": words}, f)
    vt = {"lines": [{"id": i, "text": t, "start": s, "end": e, "kind": "narrator"} for i, s, e, t in lines]}
    if pace is not None:
        vt["pace"] = pace
    with open(os.path.join(film, "audio", "voice-timing.json"), "w") as f:
        json.dump(vt, f)
    js = ["export const BEATS = ["]
    for b in beats:
        extra = "".join(f", {k}: {json.dumps(b[k])}" for k in ("src", "turn", "answer", "follow") if k in b)
        pl = json.dumps([b["plate"]] if b.get("plate") else [])
        js.append(f'  {{ id: "{b["id"]}", beats: 4, plate: {pl}, say: {json.dumps(b.get("say", ""))}{extra} }},')
    js.append("];")
    js.append(f"export default {{ title: {json.dumps(question)}, question: {json.dumps(question)}, bpm: 120, beats: BEATS"
              + (f", follow: {json.dumps(follow)}" if follow else "") + (f", meter: {{ payoffAt: {json.dumps(payoff)} }}" if payoff else "") + " };")
    with open(os.path.join(film, "short.js"), "w") as f:
        f.write("\n".join(js))
    with open(os.path.join(film, "package.json"), "w") as f:
        f.write('{"type": "module"}')
    for slug, master in extra_films:
        d = os.path.join(root, "films", "ch", slug)
        os.makedirs(os.path.join(d, os.path.dirname(master)))
        open(os.path.join(d, master), "w").close()
    return film


def kinds(r):
    return [k for k, _, _ in r["flags"]]


class RehookTest(unittest.TestCase):
    def beats(self):
        return [{"id": "b1", "start": 0, "plate": "why do owls turn?"}, {"id": "b2", "start": 5}, {"id": "b3", "start": 10}, {"id": "b4", "start": 15}]

    def test_gap_reported_with_span_and_beats(self):
        d = tree(self.beats(), [("b2", 5.5, 8, "Owls have long tube eyes."), ("b3", 10.5, 13, "They cannot roll them.")], duration=20)
        r = analyse(d)
        gaps = [m for k, _, m in r["flags"] if k == "REHOOK"]
        self.assertEqual(len(gaps), 1)
        self.assertIn("20.0 s without a re-hook, 0.0-20.0 s (beats b1, b2, b3, b4)", gaps[0])
        self.assertTrue(any("rehook" in n and "1 gap" in n for n in r["notes"]))

    def test_turn_word_and_question_lines_are_events(self):
        d = tree(self.beats(), [("b2", 5.5, 8, "But the neck is the trick."), ("b3", 10.5, 13, "Why does the blood keep flowing?"),
                                ("b4", 15.5, 18, "Until it does not.")], duration=20)
        self.assertNotIn("REHOOK", kinds(analyse(d)))

    def test_turn_flag_and_number_beat_are_events(self):
        b = self.beats()
        b[1]["turn"] = True
        b[2]["src"] = "nih, 2013"
        d = tree(b, [("b2", 5.5, 8, "Owls have long tube eyes.")], duration=16)
        self.assertNotIn("REHOOK", kinds(analyse(d)))

    def test_new_plate_is_an_event(self):
        b = self.beats()
        b[1]["plate"] = "270 degrees"
        b[2]["plate"] = "fourteen bones"
        self.assertNotIn("REHOOK", kinds(analyse(tree(b, [], duration=16))))

    def test_announcer_phrase_is_not_a_turn_word(self):
        d = tree(self.beats(), [("b2", 5.5, 8, "Here's the thing is, owls turn."), ("b3", 10.5, 13, "Okay."), ("b4", 15.5, 18, "Fine.")], duration=20)
        self.assertIn("REHOOK", kinds(analyse(d)))

    def test_custom_gap(self):
        d = tree(self.beats(), [("b2", 5.5, 8, "Owls have eyes.")], duration=20)
        self.assertIn("REHOOK", kinds(analyse(d)))
        self.assertNotIn("REHOOK", kinds(analyse(d, rehook_gap=50)))


class AnswerTest(unittest.TestCase):
    base = [{"id": "b1", "start": 0, "plate": "why do owls turn?"}, {"id": "b2", "start": 20, "plate": "270 degrees", "src": "nih"},
            {"id": "b3", "start": 30}, {"id": "b4", "start": 48}, {"id": "b5", "start": 55}]

    def test_marked_answer_late_fails(self):
        b = [dict(x) for x in self.base]
        b[3]["answer"] = True
        r = analyse(tree(b, [("b4", 48.5, 52, "It has fourteen neck bones.")], duration=58))
        self.assertIn("ANSWER-LATE", kinds(r))
        self.assertIn("marked", " ".join(r["notes"]))

    def test_marked_answer_in_time(self):
        b = [dict(x) for x in self.base]
        b[2]["answer"] = True
        r = analyse(tree(b, [("b3", 30.5, 34, "It has fourteen neck bones.")], duration=60))
        self.assertNotIn("ANSWER-LATE", kinds(r))

    def test_inferred_answer_is_said_and_can_be_late(self):
        lines = [("b3", 30.5, 34, "Seven bones is normal."), ("b4", 46.5, 50, "Owls bend because of fourteen bones."),
                 ("b5", 55.5, 58, "Try it."), ]
        # last two lines are the share/close and never count: add a fourth line after
        lines.append(("b5x", 58.6, 59.5, "Bye."))
        b = [dict(x) for x in self.base]
        r = analyse(tree(b, lines, duration=60))
        note = next(n for n in r["notes"] if n.startswith("answer:"))
        self.assertIn("inferred", note)
        self.assertIn("b4", note)
        self.assertEqual(r["levels"].get("ANSWER-LATE"), None)   # 46.5 s is before 80% of 60 s
        r2 = analyse(tree(b, lines, duration=55))                  # 80% of 55 s = 44 s: the inferred answer at 46.5 s is late
        self.assertIn("ANSWER-LATE", kinds(r2))
        self.assertEqual(r2["levels"]["ANSWER-LATE"], "FAIL")

    def test_number_plate_late_fails(self):
        b = [{"id": "b1", "start": 0, "plate": "why?"}, {"id": "b2", "start": 50, "plate": "270", "src": "x"}]
        r = analyse(tree(b, [("b2", 50.5, 53, "Because bones.")], duration=60))
        self.assertIn("ANSWER-LATE", kinds(r))
        self.assertEqual(kinds(r).count("ANSWER-LATE"), 1)   # one flag, not one for the line and one for the plate

    def test_missing_when_nothing_to_infer(self):
        b = [{"id": "b1", "start": 0, "plate": "why do owls turn?"}, {"id": "b2", "start": 10}]
        r = analyse(tree(b, [], duration=60))
        self.assertIn("ANSWER-MISSING", kinds(r))

    def test_muted_when_no_plate_carries_it(self):
        b = [{"id": "b1", "start": 0, "plate": "why do owls turn?"}, {"id": "b2", "start": 20, "src": "nih"}, {"id": "b3", "start": 30}]
        lines = [("b2", 20.5, 23, "Owls turn because fourteen bones."), ("b3", 40, 42, "x"), ("b3y", 44, 45, "y"), ("b3z", 46, 47, "z")]
        r = analyse(tree(b, lines, duration=60))
        self.assertIn("ANSWER-MUTED", kinds(r))

    def test_number_plate_counts_as_muted_answer(self):
        b = [{"id": "b1", "start": 0, "plate": "why do owls turn?"}, {"id": "b2", "start": 20, "plate": "270 degrees", "src": "nih"}]
        r = analyse(tree(b, [("b2", 20.5, 23, "Owls turn because fourteen bones.")], duration=60))
        self.assertNotIn("ANSWER-MUTED", kinds(r))

    def test_payoff_at_names_the_number_beat(self):
        b = [{"id": "b1", "start": 0, "plate": "why?"}, {"id": "b2", "start": 10, "plate": "a"}, {"id": "b3", "start": 40, "plate": "270"}]
        r = analyse(tree(b, [("b3", 40.5, 43, "Because bones.")], duration=60, payoff="b3+0.2"))
        self.assertTrue(any("number beat b3" in n for n in r["notes"]))


class PaceTest(unittest.TestCase):
    b = [{"id": "b1", "start": 0, "plate": "why?"}]
    l = [("b1", 0.5, 3, "Owls turn.")]

    def test_slow_fast_and_ok(self):
        self.assertIn("SLOW-VOICE", kinds(analyse(tree(self.b, self.l, target=(3.5, 3.7), pace=3.0))))
        self.assertIn("FAST-VOICE", kinds(analyse(tree(self.b, self.l, target=(3.5, 3.7), pace=4.1))))
        r = analyse(tree(self.b, self.l, target=(3.5, 3.7), pace=3.4))
        self.assertNotIn("SLOW-VOICE", kinds(r))
        self.assertNotIn("FAST-VOICE", kinds(r))

    def test_no_target_no_check(self):
        r = analyse(tree(self.b, self.l, pace=2.0))
        self.assertNotIn("SLOW-VOICE", kinds(r))
        self.assertTrue(any("not checked" in n for n in r["notes"]))

    def test_pace_from_words_when_missing(self):
        r = analyse(tree(self.b, [("b1", 0, 2, "one two three four five six")], target=(3.5, 3.7)))   # 3 words/s
        self.assertIn("SLOW-VOICE", kinds(r))


class FollowTest(unittest.TestCase):
    def film(self, follow, say="A new why every day.", end=None, **kw):
        b = [{"id": "b1", "start": 0, "plate": "why?"}, {"id": "b2", "start": 38, "say": say, "follow": True},
             {"id": "b3", "start": 42, "say": "And that's the reason."}]
        return tree(b, [("b2", 38.2, end or 39.5, say)], follow=follow, duration=56, **kw)

    def test_late_follow_line(self):
        b = [{"id": "b1", "start": 0, "plate": "why?"}, {"id": "b2", "start": 50, "say": "A new why every day."}]
        r = analyse(tree(b, [("b2", 50.2, 51.5, "A new why every day.")], follow={"arm": "line"}, duration=56))
        self.assertIn("FOLLOW-LATE", kinds(r))

    def test_not_set(self):
        r = analyse(self.film(None))
        self.assertIn("follow: not set", r["notes"])
        self.assertFalse([k for k in kinds(r) if k.startswith("FOLLOW")])

    def test_line_ok(self):
        r = analyse(self.film({"arm": "line", "line": "A new why every day."}))
        self.assertFalse([k for k in kinds(r) if k.startswith("FOLLOW")])

    def test_no_spoken_line_in_close(self):
        b = [{"id": "b1", "start": 0, "plate": "why?"}, {"id": "b2", "start": 50}]
        r = analyse(tree(b, [], follow={"arm": "line"}, duration=56))
        self.assertIn("FOLLOW-CLOSE", kinds(r))

    def test_too_many_words_and_too_long(self):
        r = analyse(self.film({"arm": "line"}, say="A new why every single day for as long as you like."))
        self.assertIn("FOLLOW-LONG", kinds(r))
        r = analyse(self.film({"arm": "line"}, end=41.0))
        self.assertIn("FOLLOW-LONG", kinds(r))

    def test_bait_wording(self):
        for say in ("Follow for more.", "Link in bio.", "Smash that button.", "Comment below."):
            self.assertIn("FOLLOW-BAIT", kinds(analyse(self.film({"arm": "line"}, say=say))), say)

    def test_door_needs_a_rendered_master(self):
        r = analyse(self.film({"arm": "door", "door": "tomorrow"}))
        self.assertIn("FOLLOW-DOOR", kinds(r))
        r = analyse(self.film({"arm": "door", "door": "tomorrow"}, extra_films=[("tomorrow", "out/film.mp4")]))
        self.assertNotIn("FOLLOW-DOOR", kinds(r))
        r = analyse(self.film({"arm": "door", "door": "tomorrow"}, extra_films=[("tomorrow", "publish/tomorrow.mp4")]))
        self.assertNotIn("FOLLOW-DOOR", kinds(r))
        r = analyse(self.film({"arm": "door", "door": "../slug"}, extra_films=[("tomorrow", "out/film.mp4")]))
        self.assertIn("FOLLOW-DOOR", kinds(r))

    def test_exit_code_unchanged(self):
        import subprocess, sys
        d = self.film({"arm": "line"}, say="Follow for more.")
        here = os.path.dirname(os.path.abspath(__file__))
        ok = subprocess.run([sys.executable, os.path.join(here, "short_map.py"), d], capture_output=True)
        strict = subprocess.run([sys.executable, os.path.join(here, "short_map.py"), d, "--strict"], capture_output=True)
        self.assertEqual((ok.returncode, strict.returncode), (0, 1))


if __name__ == "__main__":
    unittest.main()
