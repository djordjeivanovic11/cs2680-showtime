"""Tests for performance_scan.py, on synthetic fixtures only.

    python3 -m unittest skills/voice-performance/scripts/test_performance_scan.py
    (or, from this directory: python3 -m unittest test_performance_scan -v)
"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import performance_scan as ps  # noqa: E402


def film(script, voice=None, timing=None):
    d = Path(tempfile.mkdtemp())
    (d / "audio").mkdir()
    (d / "script.md").write_text("# Script: t\n\n## Narration\n\n" + script.strip() + "\n")
    if voice is not None:
        (d / "audio" / "voice.json").write_text(json.dumps(voice))
    if timing is not None:
        (d / "audio" / "timing.json").write_text(json.dumps(timing))
    return d


def codes(F, level=None):
    return [i["code"] for i in F.items if level is None or i["level"] == level]


class Parse(unittest.TestCase):
    def test_pause_acts_beats(self):
        p = ps.parse_script('# x\n\n## Narration\n\n[act:0 "A"]\n[b1] {pic} Hello there.[c1] {pause 2s}\n\n[b2] Second one.\n')
        self.assertEqual(len(p), 2)
        self.assertEqual(p[0]["pauseAfter"], 2.0)
        self.assertEqual(p[0]["act"]["n"], 0)
        self.assertEqual(p[1]["tokens"][0]["beats"], ["b2"])

    def test_heading_refused(self):
        with self.assertRaises(ps.ParseError):
            ps.parse_script("## Narration\n\n# Heading\n")

    def test_merge_respects_acts_and_pauses(self):
        p = ps.parse_script('## Narration\n\n[b1] One two.\n\n[b2] Three four. {pause 1s}\n\n[b3] Five six.\n\n[act:1 "B"]\n[b4] Seven eight.\n')
        m = ps.merge_short_paragraphs(p, 200)
        self.assertEqual(len(m), 3)  # b1+b2 merged; pause blocks b3; act blocks b4


class Chunking(unittest.TestCase):
    def test_gap_rules(self):
        d = film('[act:0 "A"]\n[b1] First paragraph here for you.\n\n[b2] Second paragraph is here now. {pause 2s}\n\n[b3] Third paragraph sits here again.\n\n[act:1 "B"]\n[b4] Fourth paragraph opens act two.',
                 {"pause": {"lead": 1, "paragraph": 0.5, "act": 1.5, "tail": 1}})
        paras = ps.parse_script((d / "script.md").read_text())
        chunks, _ = ps.build_chunks(paras, json.loads((d / "audio" / "voice.json").read_text()), 2400)
        self.assertEqual([c["gap"] for c in chunks], [1, 0.5, 2.0, 1.5])
        self.assertTrue(chunks[2]["authored_pause"])

    def test_long_paragraph_splits_at_sentence(self):
        sent = "This sentence has some words in it. "
        d = film("[b1] " + sent * 80)
        paras = ps.parse_script((d / "script.md").read_text())
        chunks, _ = ps.build_chunks(paras, {}, 600)
        self.assertGreater(len(chunks), 1)
        self.assertEqual(chunks[1]["gap"], ps.IN_PARAGRAPH_GAP)


class Checks(unittest.TestCase):
    def run_scan(self, script, voice=None, timing=None):
        res, F, _ = ps.scan(film(script, voice or {}, timing))
        return res, F

    def test_short_chunk_and_cause_split(self):
        _, F = self.run_scan("[b1] The pump pushes water uphill against gravity and it needs a lot of energy to do that.\n\n[b2] So it runs all night, because the tank must stay full for the morning rush of customers.\n\n[b3] Done.")
        self.assertIn("CAUSE_SPLIT", codes(F, "WARN"))
        self.assertIn("SHORT_CHUNK", codes(F, "WARN"))

    def test_authored_pause_downgrades_cause_split(self):
        _, F = self.run_scan("[b1] The pump pushes water uphill against gravity and it needs a lot of energy. {pause 1.5s}\n\n[b2] So it runs all night, because the tank must stay full for the morning rush of customers.")
        self.assertNotIn("CAUSE_SPLIT", codes(F, "WARN"))
        self.assertIn("CAUSE_SPLIT", codes(F, "INFO"))

    def test_merge_removes_boundary(self):
        s = "[b1] The pump pushes water uphill and it needs a lot of energy.\n\n[b2] So it runs all night, because the tank must stay full."
        _, F1 = self.run_scan(s)
        _, F2 = self.run_scan(s, {"merge_short_paragraphs_chars": 400})
        self.assertIn("CAUSE_SPLIT", codes(F1))
        self.assertNotIn("CAUSE_SPLIT", codes(F2))

    def test_same_length_and_staccato_runs(self):
        _, F = self.run_scan("[b1] The pump is on now. The tank is full now. The pipe is hot now. The valve is shut now. The gauge reads high.")
        self.assertIn("SAME_LENGTH_RUN", codes(F))
        _, F = self.run_scan("[b1] It fills. Then it stops. Water waits. The pump runs a long cycle every single night because the reservoir sits so far below the town.")
        self.assertIn("STACCATO_RUN", codes(F))

    def test_varied_sentences_not_flagged(self):
        _, F = self.run_scan("[b1] The pump runs all night because the reservoir sits far below the town, which means the water has to climb two hundred metres. It is slow work. Nobody notices until the morning rush, when the taps run dry for ten minutes and the baker complains.")
        self.assertNotIn("SAME_LENGTH_RUN", codes(F))
        self.assertNotIn("STACCATO_RUN", codes(F))

    def test_pronunciation_candidates_and_alias(self):
        s = "[b1] Then Zvezdana made the 4K display with a GPU. In 1500 tokens the NASA team met."
        _, F = self.run_scan(s)
        msgs = " ".join(i["msg"] for i in F.items if i["code"] == "NO_ALIAS")
        self.assertIn("Zvezdana", msgs)
        self.assertIn("4K", msgs)
        self.assertIn("GPU", msgs)
        _, F = self.run_scan(s, {"pronunciations": {"Zvezdana": "Zvez-DAH-na", "GPU": "G P U", "4K": "four K", "NASA": "nassa"}})
        msgs = " ".join(i["msg"] for i in F.items if i["code"] == "NO_ALIAS")
        self.assertNotIn("Zvezdana", msgs)
        self.assertNotIn("GPU", msgs)

    def test_year_ambiguity(self):
        _, F = self.run_scan("[b1] The model reads 1500 tokens per second, but in 1919 it was different, and 1200 km away.")
        amb = [i["msg"] for i in F.items if i["code"] == "NO_ALIAS" and "ambiguous" in i["msg"]]
        self.assertEqual(len(amb), 1)
        self.assertIn("1500", amb[0])

    def test_questions_listed(self):
        res, F = self.run_scan("[b1] Why does it climb? The door? A pump does it. {pause 1.5s}\n\n[b2] Fine.")
        self.assertIn("QUESTIONS", codes(F))
        self.assertIn("Questions to listen for", res["report"])
        self.assertIn("| yes |", res["report"])  # 'The door?' reads as a statement risk

    def test_pause_density_reported(self):
        res, F = self.run_scan("[b1] One sentence here. {pause 1s}\n\n[b2] Another sentence there. {pause 2s}\n\n[b3] Last one.")
        self.assertIn("2 authored", res["report"])

    def test_error_markup_and_alias(self):
        _, F = self.run_scan("[b1] This is *very* important <break time=1s/> here.")
        self.assertIn("MARKUP", codes(F, "ERROR"))
        _, F = self.run_scan("[b1] Fine words here.", {"pronunciations": {"a": "ay", "X": "e<x>"}})
        self.assertGreaterEqual(codes(F, "ERROR").count("ALIAS_COMMON_WORD") + codes(F, "ERROR").count("ALIAS_BAD_VALUE"), 2)

    def test_uniform_gaps_and_many_seams(self):
        paras = "\n\n".join(f"[b{i}] A short line number {i} sits alone here." for i in range(1, 13))
        _, F = self.run_scan(paras, {"wpm_estimate": 140})
        self.assertIn("UNIFORM_GAPS", codes(F))
        self.assertIn("MANY_SEAMS", codes(F))


class Cli(unittest.TestCase):
    def test_exit_codes_and_report(self):
        clean = film("[b1] The pump runs all night because the reservoir sits far below the town, which means the water has to climb two hundred metres before it reaches a single tap.")
        self.assertEqual(ps.main([str(clean)]), 0)
        rep = (clean / "audio" / "performance-scan.md").read_text()
        self.assertIn("AUDIO NOT HEARD", rep)
        bad = film("[b1] A *bold* claim here.")
        self.assertEqual(ps.main([str(bad)]), 1)
        self.assertEqual(ps.main([str(Path(tempfile.mkdtemp()))]), 2)

    def test_parse_failure_is_error(self):
        d = film("[b1] Hello. [b1] Again.")
        self.assertEqual(ps.main([str(d)]), 1)

    def test_timing_measured_section_and_stale_detection(self):
        script = "[act:0 \"A\"]\n[b1] First paragraph is here and it is long enough to be fine for now.\n\n[b2] Second paragraph is here and it is also long enough to be fine."
        timing = {"synthetic": False, "model": "m", "duration": 12.0, "beats": {}, "acts": {"act0": {"n": 0, "title": "A", "beat": "b1", "t": 0}},
                  "chunks": [{"id": "c01", "start": 1.0, "end": 5.0}, {"id": "c02", "start": 5.5, "end": 9.5}, {"id": "c03", "start": 10.0, "end": 11.5}],
                  "words": [{"w": "a", "start": 1, "end": 1.1, "chunk": "c01"}] * 10 + [{"w": "b", "start": 5.5, "end": 5.6, "chunk": "c02"}] * 10 + [{"w": "so", "start": 10, "end": 10.1, "chunk": "c03"}] * 3}
        d = film(script, {}, timing)
        res, F, _ = ps.scan(d)
        self.assertIn("Measured from the existing", res["report"])
        self.assertIn("chunks but the current script", res["report"])  # 3 measured vs 2 predicted


if __name__ == "__main__":
    unittest.main()
