"""Offline regression tests. All writes go to isolated temporary directories."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import xml.etree.ElementTree as ET

from tools import build, collect


JOURNAL = ["JF", "Test Journal", "1234-5678", "Finance"]
ARXIV = ["arXiv", "Test Atom", "https://example.org/atom", "q-fin"]
RSS = ["BIS", "Test RSS", "https://example.org/feed", "Research"]
TODAY = "2026-06-30"


def paper(**changes):
    return {
        "type": "journal-article", "DOI": "10.1000/TEST",
        "title": ["<i>Portfolio</i>  choice &amp; risk"],
        "published-online": {"date-parts": [[2026, 2, 3]]},
        "published": {"date-parts": [[2026, 9]]},
        "author": [{"given": "Ada", "family": "Lee"}, {"name": "Study Group"}],
        "abstract": "<jats:p>Detailed empirical benchmark</jats:p>",
        **changes,
    }


def crossref_body(*entries):
    return json.dumps({"message": {"items": list(entries)}}).encode()


def atom(version):
    return f"""<feed xmlns="http://www.w3.org/2005/Atom"><entry>
    <title>Pricing options</title><id>http://arxiv.org/abs/2601.12345v{version}</id>
    <author><name>A. Li</name></author><author><name>B. Hu</name></author>
    <published>2026-01-27T12:00:00Z</published>
    <summary>Monte Carlo and error bounds</summary></entry></feed>""".encode()


def card(**changes):
    return {
        **dict.fromkeys(build.KEYS, "Test"),
        "id": "study", "doi": "10.1000/test", "url": "https://doi.org/10.1000/test",
        "scope": "全文", "track": "P", "date": TODAY, "scores": [3] * 5,
        **changes,
    }


class ReviewTests(unittest.TestCase):
    def test_thresholds_and_rounding(self):
        for scores, total, level in [
            ([0] * 5, 0, "背景跟踪"), ([2, 2, 2, 2, 3], 54, "背景跟踪"),
            ([1, 2, 3, 2, 3], 55, "优先精读"), ([4, 3, 2, 2, 1], 63, "优先精读"),
            ([1, 4, 4, 2, 3], 74, "优先精读"), ([3] * 5, 75, "立项复核"),
            ([4] * 5, 100, "立项复核"),
        ]:
            with self.subTest(scores=scores):
                self.assertEqual(build.grade(card(scores=scores)), (total, level))

    def test_hard_gates_take_precedence(self):
        self.assertEqual(build.grade(card(hold=True, scores=[4] * 5)), (100, "暂停使用"))
        self.assertEqual(build.grade(card(scope="摘要", scores=[4] * 5)), (100, "优先精读"))
        for index in range(1, 5):
            scores = [4] * 5
            scores[index] = 1
            total, level = build.grade(card(scores=scores))
            self.assertGreaterEqual(total, 75)
            self.assertEqual(level, "优先精读")

    def test_scores_require_five_integers_between_zero_and_four(self):
        for values in ([1] * 4, [2] * 6, [5] * 5, [-1] * 5, [True] * 5, [2.0] * 5):
            with self.subTest(values=values), self.assertRaises(ValueError):
                build.grade(card(scores=values))

    def test_validation_rejects_invalid_dates_missing_evidence_and_duplicates(self):
        for changes in ({"date": "2025-02-29"}, {"date": "2026-13"}, {"question": " "},
                        {"track": "X"}, {"scope": "题录"}, {"id": "A B"}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                build.validate([card(**changes)])
        for other in (card(doi=""), card(id="other", doi="10.1000/TEST")):
            with self.assertRaises(ValueError):
                build.validate([card(), other])
        self.assertEqual(build.validate([card(date="2024-02-29")]), {"10.1000/test"})

    def test_closed_book_diagnostics_point_to_existing_units(self):
        quiz = build.diagnosis()
        units = {u["id"] for u in build.read("learning")}
        self.assertEqual([q[0][0] for q in quiz], list("ABCDEF"))
        for _, question, refs, answer in quiz:
            self.assertTrue(set(refs.split("、")) <= units)
            self.assertTrue(question and answer)
            self.assertNotIn("$", question + answer)


class MetadataTests(unittest.TestCase):
    def test_crossref_extracts_online_date_and_sanitized_metadata(self):
        row, = collect.records(crossref_body(paper()), JOURNAL, TODAY)
        self.assertEqual(row["title"], "Portfolio choice & risk")
        self.assertEqual(row["date"], "2026-02-03")
        self.assertEqual(row["authors"], "Ada Lee, Study Group")
        self.assertEqual(row["doi"], "10.1000/test")
        self.assertEqual(row["url"], "https://doi.org/10.1000/test")
        self.assertIs(row["abstract"], True)
        self.assertIn("基准", row["hints"])
        self.assertNotIn("Detailed empirical", json.dumps(row))

    def test_crossref_excludes_front_matter_and_notices(self):
        body = crossref_body(
            paper(type="journal-issue"), paper(title=[]), paper(title=["Editorial"]),
            paper(title=["Correction to a paper"]), paper(title=["Retraction notice"]),
            paper(**{"update-to": [{"type": "correction"}]}), paper(),
        )
        self.assertEqual(len(list(collect.crossref(body, "JF"))), 1)
        with self.assertRaises(ValueError):
            list(collect.crossref(crossref_body(), "JF"))

    def test_nber_only_takes_working_papers(self):
        body = crossref_body(paper(DOI="10.3386/c1234"), paper(DOI="10.3386/W12345"), paper())
        row, = collect.crossref(body, "NBER")
        self.assertEqual(row[-1], "10.3386/w12345")
        self.assertIn("/prefixes/10.3386/", collect.endpoint(["NBER", "", "10.3386", ""]))
        self.assertIn("/journals/1234-5678/", collect.endpoint(JOURNAL))
        self.assertEqual(collect.endpoint(ARXIV), ARXIV[2])

    def test_dates_handle_missing_precision_and_reject_invalid_or_future_values(self):
        dates = [[2026], [2026, 1], [2024, 2, 29], [2026, 6, 30],
                 [2023, 12, 31], [2026, 7], [2026, 6, 31], [2025, 2, 29], []]
        body = crossref_body(*(paper(DOI=f"10.1000/{i}", **{
            "published-online": None, "published": {"date-parts": [parts]}
        }) for i, parts in enumerate(dates)))
        rows = collect.records(body, JOURNAL, TODAY)
        self.assertEqual([r["date"] for r in rows], ["2026", "2026-01", "2024-02-29", TODAY])

    def test_atom_versions_share_identity_and_use_latest_link(self):
        old, = collect.records(atom(1), ARXIV, TODAY)
        revised, = collect.records(atom(2), ARXIV, TODAY)
        self.assertEqual(old["id"], revised["id"])
        self.assertEqual(old["authors"], "A. Li, B. Hu")
        self.assertEqual(old["date"], "2026-01-27")
        self.assertEqual(old["methods"], ["蒙特卡洛"])
        old["seen"] = "2026-02-01"
        row, = collect.merge([old], [revised], TODAY)
        self.assertEqual(row["seen"], "2026-02-01")
        self.assertEqual(row["url"], "https://arxiv.org/abs/2601.12345v2")

    def test_rss_guids_and_publication_dates(self):
        raw = b"""<rss><channel><item><title>Yields &amp; bonds</title>
            <guid>http://example.org/01</guid><pubDate>Mon, 02 Mar 2026 11:30:00 GMT</pubDate>
            </item><item><title>Invalid</title><link>ftp://example.org/bad</link>
            <date>2026-03-02</date></item><item><title>Missing host</title>
            <link>https:///path</link><date>2026-03-02</date></item></channel></rss>"""
        row, = collect.records(raw, RSS, TODAY)
        self.assertEqual(row["date"], "2026-03-02")
        self.assertEqual(row["title"], "Yields & bonds")
        self.assertEqual(row["url"], "https://example.org/01")

    def test_rdf_bulletins_with_reused_links_remain_distinct(self):
        raw = b"""<rdf:RDF xmlns:rdf="urn:rdf" xmlns:dc="urn:dc">
        <item><title>Update</title><link>https://example.org/</link>
        <dc:date>2026-04-02T01:02:03Z</dc:date><dc:creator>Research Desk</dc:creator></item>
        <item><title>Update</title><link>https://example.org/</link>
        <dc:date>2026-04-03T01:02:03Z</dc:date></item></rdf:RDF>"""
        first, last = collect.records(raw, ["BOJ", *RSS[1:]], TODAY)
        self.assertEqual(first["authors"], "Research Desk")
        self.assertNotEqual(first["id"], last["id"])

    def test_rejects_non_feeds_and_xml_entities(self):
        for raw in (b"<html/>", b"<rss/>", b"<!DOCTYPE rss [<!ENTITY item 'test'>]><rss/>"):
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                list(collect.feed(raw, "BIS"))


class ClassificationTests(unittest.TestCase):
    def test_title_precedes_abstract_and_priority_is_capped(self):
        abstract = "Liquidity, regression, empirical benchmark, robustness, out-of-sample error bounds"
        result = collect.classify("Implied volatility of Japanese options", abstract, "JF")
        self.assertEqual((result["track"], result["topic"]), ("Q", "期权与对冲"))
        self.assertEqual((result["market"], result["asset"]), ("日本", "期权"))
        self.assertEqual(result["methods"], ["回归"])
        self.assertEqual(len(result["hints"]), 4)
        self.assertEqual(result["priority"], 6)
        self.assertEqual(collect.classify("Options", abstract, "arXiv")["priority"], 5)

    def test_task_and_market_detection_with_unmatched_fallback(self):
        for title, track, market, asset in (
            ("US stock market liquidity", "P", "美国", "股票"),
            ("Hong Kong bond yields", "交叉", "中国香港", "债券与利率"),
            ("A-share stock returns", "P", "中国", "股票"),
            ("A shared approach", "待分", "未识别", "未识别"),
            ("Optional stopping", "待分", "未识别", "未识别"),
        ):
            with self.subTest(title=title):
                r = collect.classify(title, "", "JF")
                self.assertEqual((r["track"], r["market"], r["asset"]), (track, market, asset))


class PipelineTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)

    def test_newer_dates_then_priority_and_stable_tiebreak(self):
        values = [
            {"source": "JF", "date": when, "priority": rank, "id": key}
            for key, when, rank in (("d", "2024", 6), ("b", TODAY, 1), ("a", TODAY, 1), ("c", TODAY, 2))
        ]
        rows = collect.merge([], values, TODAY)
        self.assertEqual([r["id"] for r in rows], ["c", "b", "a", "d"])
        self.assertEqual(collect.merge(rows, values[::-1], "later"), rows)
        self.assertTrue(all(r["seen"] == TODAY for r in rows))

    def test_retention_limits_per_source(self):
        entries = [{"source": k, "id": f"{k}{i}", "date": TODAY, "priority": 1}
                   for k in ("arXiv", "JF") for i in range(255)]
        keys = [r["source"] for r in collect.merge([], entries, TODAY)]
        self.assertEqual(keys.count("JF"), 100)
        self.assertEqual(keys.count("arXiv"), 250)

    def test_unavailable_feed_retains_previous_entries_and_last_success(self):
        snap = self.folder / "inbox.json"
        previous = {"health": {"JF": {"ok": True, "last": "previous"}},
                    "items": list(collect.records(crossref_body(paper()), JOURNAL, TODAY))}
        snap.write_text(json.dumps(previous))
        with (patch.object(collect, "SNAPSHOT", snap), patch.object(collect, "SOURCES", [JOURNAL]),
              patch.object(collect, "request", return_value=b"{}") as fetch, patch("time.sleep"),
              patch("sys.argv", ["collect.py"]), patch("builtins.print"), self.assertRaises(SystemExit)):
            collect.main()
        self.assertEqual(fetch.call_count, 2)
        out = json.loads(snap.read_text())
        self.assertFalse(out["health"]["JF"]["ok"])
        self.assertEqual(out["health"]["JF"]["last"], "previous")
        self.assertEqual(out["items"], previous["items"])

    def test_build_excludes_reviewed_dois_and_unconfigured_sources(self):
        row, = collect.records(crossref_body(paper()), JOURNAL, TODAY)
        feed = {"health": {}, "checked": TODAY, "items": [
            dict(row, doi="10.1000/TEST"), dict(row, source="removed", doi=""),
            dict(row, id="pending", doi="10.1000/new"),
        ]}
        data = {"p": [card()], "q": [], "spotlight": [], "inbox": feed,
                "sources": [JOURNAL], "manual": [], "learning": []}
        with patch.object(build, "DATA", self.folder), patch.object(build, "read", side_effect=data.__getitem__):
            self.assertEqual([r["id"] for r in build.assemble()["items"]], ["pending"])
            data["manual"] = [{"url": "http://example.org"}]
            with self.assertRaises(ValueError):
                build.assemble()

    def test_rss_orders_by_discovery_limits_and_escapes_text(self):
        row, = collect.records(crossref_body(paper()), JOURNAL, TODAY)
        entries = [dict(row, id=str(i), seen=f"{i:03}") for i in range(83)]
        with patch.object(build, "PUBLIC", self.folder):
            build.rss(entries)
        items = ET.parse(self.folder / "feed.xml").findall("channel/item")
        self.assertEqual(len(items), 80)
        self.assertEqual(items[0].findtext("guid"), "82")
        self.assertEqual(items[0].findtext("title"), "[JF] Portfolio choice & risk")


if __name__ == "__main__":
    unittest.main()
