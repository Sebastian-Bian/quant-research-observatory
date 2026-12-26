"""Regression checks for publisher metadata and explicit evidence tags."""
import unittest
from tools import build, collect


class EvidenceTests(unittest.TestCase):
    def test_priority_given_to_title_over_incidental_verb(self):
        row = collect.classify("Equity risk premium", "The strategy yields improvements, allowing us to test...", "MS")
        self.assertEqual(row["asset"], "股票")
        self.assertEqual(row["market"], "未识别")

    def test_ecb_bare_ampersand(self):
        sample = b'<rss><item><title>R&D and M&amp;A</title><link>https://example.org/a</link></item></rss>'
        row, = collect.feed(sample, "ECB")
        self.assertEqual(row[0], "R&D and M&A")

    def test_card_evidence_is_traceable(self):
        cards = build.assemble()["cards"]
        for card in cards:
            if card.get("oversight"):
                self.assertTrue(card.get("oversightNote"))
            self.assertIn(card["scope"], ["全文", "摘要"])

    def test_no_duplicate_reviewed_dois_in_feed(self):
        d = build.assemble()
        reviewed = {x["doi"].lower() for x in d["cards"] if x["doi"]}
        self.assertTrue(all(x["doi"].lower() not in reviewed for x in d["items"]))
