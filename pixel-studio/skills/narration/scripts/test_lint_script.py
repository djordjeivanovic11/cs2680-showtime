"""Tests for lint_script.py. Run: python3 -m unittest discover -s skills/narration/scripts"""
import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(__file__))
from lint_script import beat_table, find_numbers, lint, narration_section, read_topic_words, strip_markup  # noqa: E402

CLEAN = """# Script: test

## Outline

- Central question: why does the tower stand?

## Narration

[act:0 "A tower on mud"]
[b1] {wide: the tower at dawn · label: THE TOWER} You'd think a stone tower needs rock under it.[c1]
[b2] {cutaway: grey mud under the street} This one stands on mud.[c2] {pause 1.5s}

[act:1 "The poles"]
[b3] {poles hammered in, one by one} So the builders hammered wooden poles into the mud.[c3]
[b4] {push-in on one pole} Each pole squeezes the mud around it. Why does that help? [b5] {mud packs tight} Packed mud can hold weight.[c4]
"""


def levels(issues, level):
    return [i["rule"] for i in issues if i["level"] == level]


class StripTest(unittest.TestCase):
    def test_only_spoken_words_remain(self):
        spoken = " ".join(strip_markup(narration_section(CLEAN)).split())
        self.assertTrue(spoken.startswith("You'd think a stone tower needs rock under it."))
        for marker in ("[b", "[c", "{", "act:", "label", "pause", "Outline"):
            self.assertNotIn(marker, spoken)

    def test_beat_table_pairs_notes_and_words(self):
        table = beat_table(narration_section(CLEAN))
        self.assertEqual([b for b, _, _ in table], ["b1", "b2", "b3", "b4", "b5"])
        self.assertEqual(table[1], ("b2", "cutaway: grey mud under the street", "This one stands on mud."))


class LintTest(unittest.TestCase):
    def test_clean_script_has_no_errors(self):
        stats, issues, _, _ = lint(CLEAN)
        self.assertEqual(levels(issues, "ERROR"), [])
        self.assertEqual(stats["beats"], 5)
        self.assertEqual(stats["claim_tagged_sentences"], 4)
        self.assertEqual(stats["questions"], 1)

    def test_style_errors(self):
        bad = CLEAN.replace("This one stands on mud.", "This one stands on mud; it is a testament to engineering — truly.")
        bad = bad.replace("Packed mud can hold weight.", "Packed mud can hold weight: a lot of it, highlighting the strength.")
        rules = levels(lint(bad)[1], "ERROR")
        for expected in ("semicolon", "em dash", "banned word", "colon", "participial"):
            self.assertTrue(any(expected in r for r in rules), f"missing {expected}: {rules}")

    def test_teaching_tells(self):
        bad = CLEAN.replace("This one stands on mud.", "This one stands on mud. Hold on to that, it matters later.")
        bad = bad.replace("Packed mud can hold weight.", "Packed mud basically handles the weight and stuff.")
        issues = lint(bad)[1]
        self.assertTrue(any(r.startswith("IOU") for r in levels(issues, "ERROR")))
        warns = levels(issues, "WARN")
        for expected in ("vagueness term (say", "vagueness term (name", "vague verb"):
            self.assertTrue(any(w.startswith(expected) for w in warns), f"missing {expected}: {warns}")
        # a kind of thing is not a hedge, and remembering what was explained is not an IOU
        ok = CLEAN.replace("This one stands on mud.", "This one stands on a kind of mud. Remember the poles?")
        rules = [i["rule"] for i in lint(ok)[1]]
        self.assertFalse(any(r.startswith(("IOU", "vagueness")) for r in rules), rules)

    def test_long_sentence(self):
        long = " ".join(["word"] * 26) + "."
        rules = levels(lint(CLEAN.replace("Packed mud can hold weight.", long))[1], "ERROR")
        self.assertIn("sentence > 25 words", rules)

    def test_format_errors_the_voiceover_would_hit(self):
        self.assertTrue(any("Narration" in r for r in levels(lint("[b1] {x} Hello there.")[1], "ERROR")))
        heading = CLEAN.replace('[act:1 "The poles"]', "# Act 1 · The poles")
        self.assertTrue(any("heading" in r for r in levels(lint(heading)[1], "ERROR")))
        twice = CLEAN.replace("[b5]", "[b4]")
        self.assertIn("beat appears twice", levels(lint(twice)[1], "ERROR"))
        unclosed = CLEAN.replace("{mud packs tight}", "{mud packs tight")
        self.assertTrue(any("unbalanced" in r for r in levels(lint(unclosed)[1], "ERROR")))

    def test_beat_warnings(self):
        no_note = CLEAN.replace("{push-in on one pole} ", "")
        warns = lint(no_note)[1]
        self.assertTrue(any(i["rule"] == "beats without a {visual note}" and i["text"] == "b4" for i in warns))
        old_year = CLEAN.replace("This one stands on mud.", "In 452, people came here.")
        self.assertTrue(any("three-digit year" in r for r in levels(lint(old_year)[1], "WARN")))

    def test_length_target(self):
        rules = levels(lint(CLEAN, minutes=3)[1], "WARN")
        self.assertIn("length off target", rules)

    def test_cli_exit_codes(self):
        script = os.path.join(os.path.dirname(__file__), "lint_script.py")
        tmp = os.path.join(os.environ.get("TMPDIR", "/tmp"), "lint_cli_test.md")
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(CLEAN)
        ok = subprocess.run([sys.executable, script, tmp], capture_output=True, text=True)
        self.assertEqual(ok.returncode, 0, ok.stdout)
        spoken = subprocess.run([sys.executable, script, tmp, "--spoken"], capture_output=True, text=True)
        self.assertNotIn("{", spoken.stdout)
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(CLEAN.replace("mud.", "mud — delve."))
        bad = subprocess.run([sys.executable, script, tmp], capture_output=True, text=True)
        self.assertEqual(bad.returncode, 1)

    def test_cli_reads_the_brief(self):
        script = os.path.join(os.path.dirname(__file__), "lint_script.py")
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "script.md")
            with open(path, "w", encoding="utf-8") as f:
                f.write(CLEAN)
            with open(os.path.join(d, "brief.md"), "w", encoding="utf-8") as f:
                f.write("topic_words: eclipse, eclipses\n")
            off_topic = subprocess.run([sys.executable, script, path], capture_output=True, text=True)
            self.assertEqual(off_topic.returncode, 1)
            self.assertIn("topic not named", off_topic.stdout)
            with open(os.path.join(d, "brief.md"), "w", encoding="utf-8") as f:
                f.write("TOPIC_WORDS: tower\n")
            on_topic = subprocess.run([sys.executable, script, path, "--numbers"], capture_output=True, text=True)
            self.assertEqual(on_topic.returncode, 0, on_topic.stdout)
            self.assertIn("| time | kind | spoken | sentence |", on_topic.stdout)


FILLER = "The tower leans a little more each year and nobody can stop it."  # 14 words, no numbers


def narration(*paragraphs):
    return "## Narration\n\n" + "\n\n".join(f"[b{i + 1}] {{shot {i + 1}}} {p}" for i, p in enumerate(paragraphs)) + "\n"


def rules(issues, level, text):
    return [i for i in issues if i["level"] == level and text in i["rule"]]


class TopicWordsTest(unittest.TestCase):
    def test_topic_in_first_15_words_passes(self):
        issues = lint(CLEAN, topic_words=["tower", "towers"])[1]
        self.assertEqual(rules(issues, "ERROR", "topic not named"), [])

    def test_topic_after_word_15_is_an_error(self):
        late = narration(FILLER + " Then came the eclipse.")  # "eclipse" is word 18
        issues = lint(late, topic_words=["eclipse", "eclipses"])[1]
        self.assertEqual(len(rules(issues, "ERROR", "topic not named")), 1)
        early = narration("The eclipse is a vote. " + FILLER)
        self.assertEqual(rules(lint(early, topic_words=["eclipse", "eclipses"])[1], "ERROR", "topic not named"), [])

    def test_phrases_and_possessives_match(self):
        s = narration("The Electoral College's rules are odd. " + FILLER)
        self.assertEqual(rules(lint(s, topic_words=["electoral college"])[1], "ERROR", "topic not named"), [])

    def test_no_topic_words_is_info_only(self):
        issues = lint(CLEAN)[1]
        self.assertEqual(len(rules(issues, "INFO", "no topic_words")), 1)
        self.assertEqual(rules(issues, "ERROR", "topic not named"), [])

    def test_read_topic_words_from_the_brief(self):
        with tempfile.TemporaryDirectory() as d:
            script = os.path.join(d, "script.md")
            self.assertIsNone(read_topic_words(script))  # no brief at all
            with open(os.path.join(d, "brief.md"), "w", encoding="utf-8") as f:
                f.write("# Brief\n\n- **Topic_Words:** eclipse, Eclipses , `eclipse-day`\n")
            self.assertEqual(read_topic_words(script), ["eclipse", "Eclipses", "eclipse-day"])
            with open(os.path.join(d, "brief.md"), "w", encoding="utf-8") as f:
                f.write("# Brief\n\nNo topic line here.\n")
            self.assertIsNone(read_topic_words(script))


class SpokenNumbersTest(unittest.TestCase):
    def found(self, s):
        return [(text, kind) for _, text, kind in find_numbers(s)]

    def test_number_words_digits_years(self):
        self.assertEqual(self.found("They lost a hundred and twenty-five seats in 1894."),
                         [("a hundred and twenty-five", "number"), ("1894", "year")])
        self.assertEqual(self.found("In the 1960s, 2,000 people and 4 million more."),
                         [("1960s", "year"), ("2,000", "number"), ("4 million", "number")])
        self.assertEqual(self.found("It cost three thousand, nine hundred and ninety. A hundred, five hundred."),
                         [("three thousand, nine hundred and ninety", "number"), ("A hundred", "number"), ("five hundred", "number")])
        self.assertEqual(self.found("Nineteen ninety-four, then twenty twenty-six."),
                         [("Nineteen ninety-four", "year"), ("twenty twenty-six", "year")])

    def test_fractions_and_percentages_are_one_number(self):
        self.assertEqual(self.found("About two in three, two times in three, a third of them, two thirds."),
                         [("two in three", "number"), ("two times in three", "number"),
                          ("a third", "number"), ("two thirds", "number")])
        self.assertEqual(self.found("It was 45% or forty percent, eleven times out of eleven."),
                         [("45%", "number"), ("forty percent", "number"), ("eleven times out of eleven", "number")])

    def test_small_counts_count_but_a_lone_one_does_not(self):
        self.assertEqual(self.found("This one has two parties and a four-year term, one of them."),
                         [("two", "number"), ("four", "number")])
        self.assertEqual(self.found("It lost 9 in 2022, one, two, three."),
                         [("9", "number"), ("2022", "year"), ("two", "number"), ("three", "number")])

    def test_more_than_two_numbers_in_the_first_30_s(self):
        bad = narration("They lost forty seats, then nine seats, then twelve seats. " + FILLER)
        issues = lint(bad)[1]
        self.assertEqual(len(rules(issues, "WARN", "first 30 s")), 1)
        ok = narration("They lost forty seats, then nine seats. " + FILLER)
        self.assertEqual(rules(lint(ok)[1], "WARN", "first 30 s"), [])

    def test_years_do_not_count_in_the_first_30_s(self):
        years = narration("In 1994, 1998, 2002 and 2006, it rained. " + FILLER)
        self.assertEqual(rules(lint(years)[1], "WARN", "first 30 s"), [])

    def test_fifteen_second_windows(self):
        # at 150 wpm a word is 0.4 s: 40 filler words push the numbers past 0:15 and 0:30
        pad = " ".join([FILLER] * 3)
        bad = narration(pad + " They lost forty seats. Then they lost nine more.")
        warns = rules(lint(bad)[1], "WARN", "15 s window")
        self.assertEqual(len(warns), 1)
        self.assertTrue(warns[0]["text"].startswith("0:15-0:30: forty, nine"), warns[0]["text"])
        # a planned pause moves the second number into the next window
        spread = narration(pad + " They lost forty seats. {pause 12s}", "Then they lost nine more.")
        self.assertEqual(rules(lint(spread)[1], "WARN", "15 s window"), [])

    def test_sentence_pairs(self):
        bad = narration(FILLER, "In 1994 they lost fifty seats. In 2010 they lost sixty-three.")
        warns = rules(lint(bad)[1], "WARN", "two sentences")
        self.assertEqual(len(warns), 1)
        self.assertEqual(warns[0]["detail"], "1994, fifty, 2010, sixty-three")
        ok = narration(FILLER, "In 1994 they lost fifty seats. In 2010 they lost more.")
        self.assertEqual(rules(lint(ok)[1], "WARN", "two sentences"), [])

    def test_density_stats(self):
        stats = lint(narration("In 1994 they lost fifty seats. " + FILLER))[0]
        self.assertEqual((stats["spoken_numbers"], stats["spoken_years"]), (1, 1))
        self.assertGreater(stats["numbers_per_minute"], 0)
        self.assertEqual(lint(CLEAN)[0]["spoken_numbers"], 0)


class HookTimingTest(unittest.TestCase):
    def test_question_by_30_s(self):
        stats, issues, _, _ = lint(CLEAN)
        self.assertEqual(rules(issues, "WARN", "first question"), [])
        self.assertEqual(stats["first_question_at"], "0:15")  # 34 words at 0.4 s plus the 1.5 s pause

    def test_late_question_warns(self):
        late = narration(" ".join([FILLER] * 6), "Why does it lean?")  # 84 words in, about 0:35
        self.assertEqual(len(rules(lint(late)[1], "WARN", "first question after 0:30")), 1)
        self.assertEqual(rules(lint(late, wpm=200)[1], "WARN", "first question"), [])

    def test_no_question_at_all(self):
        none = narration(" ".join([FILLER] * 6))
        self.assertEqual(len(rules(lint(none)[1], "WARN", "no question in the first 30 s")), 1)


if __name__ == "__main__":
    unittest.main()
