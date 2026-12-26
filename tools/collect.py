"""Bounded, public metadata watch. Never republish publisher abstracts or PDFs."""
import argparse
from datetime import date, datetime, timezone
from email.utils import parsedate_to_datetime
import hashlib
import html
import json
from pathlib import Path
from urllib.parse import urlparse
import re
import subprocess
import time
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SOURCES = json.loads((DATA / "sources.json").read_text())
SNAPSHOT = DATA / "inbox.json"

# Order matters. Specific tasks take priority over generic terms.
TOPICS = [
    ("执行与微观结构", "P", r"order (?:book|flow|imbalance)|liquidity|microstructure|market mak|algorithmic trading|market impact|execution|price discovery|bid.ask|tick size|high.frequency|transaction cost|limit order|trading cost|intraday"),
    ("期权与对冲", "Q", r"\boptions?\b|0dte|derivative pric|hedg(?:ing|e ratio)|black.scholes|arbitrage.free|implied volatil|pricing kernel|rough volatility|stochastic volatility|heston|martingale|local volatility"),
    ("利率与信用", "交叉", r"yield curve|interest rate|term structure|treasur|bond|default risk|credit (?:risk|spread|default)|sovereign debt|fixed.income|swap rate|jgb"),
    ("组合与配置", "P", r"portfolio|asset allocation|rebalanc|optimal investment|fund (?:flow|performance)|mutual fund|risk parity|etfs?\b"),
    ("截面与因子", "P", r"asset pric|alpha\b|anomal|factor|momentum|predictab|stock return|cross.section|equity prem|return prem|risk premi|expected return|value premium|stock pric|equity market|stock market|excess return"),
    ("风险与波动", "交叉", r"volatility|tail risk|risk manag|drawdown|expected shortfall|value.at.risk|stress test|systemic risk|variance swap|contagion|covariance|financial stability"),
    ("跨市场与宏观", "P", r"commodit|futures|crude oil|exchange rate|currenc|monetary policy|capital flow|spillover|inflation|foreign exchange|central bank|bitcoin|crypto|stablecoin"),
    ("统计与机器学习", "交叉", r"econometric|forecast|predicti|bayesian|machine learning|neural net|deep learning|large language|artificial intelligence|time series|bootstrap|regression|estimation|panel data|causal"),
    ("计算与优化", "交叉", r"monte carlo|stochastic control|optimal stopping|optimization|simulation|reinforcement learning|stochastic differential|finite difference"),
]
ASSETS = [
    ("期权", r"\boptions?\b|0dte|implied volatility"), ("债券与利率", r"treasur|yields?|bonds?|interest rates?|fixed.income|term structure|sovereign|jgb|swaps?"),
    ("外汇", r"currenc|exchange rate|foreign exchange|\bfx\b"), ("商品", r"commodit|gold\b|carbon market|oil\b|natural gas|electricity"),
    ("数字资产", r"bitcoin|crypto|stablecoin|blockchain|defi\b"), ("期货", r"futures"), ("股票", r"stock|equit(y|ies)|s&p|share price|shares|nasdaq|ipo\b"),
    ("信用", r"credit|default|loan"), ("基金", r"fund\b|funds\b|\betf"), ("多资产", "multi.asset|cross.asset")
]
MARKETS = [("中国香港", r"hong kong"), ("中国", r"chin(a|ese)|\ba[- ]shares?\b|shanghai|shenzhen|renminbi"),
           ("日本", "japan|nikkei|yen market|jgb"), ("美国", r"united states|(?-i:\bU\.?S\b\.?)|s&p|nyse|nasdaq|federal reserve"),
           ("欧洲", r"euro|german|france|italian|swiss|ecb\b"), ("英国", r"british|united kingdom|\buk\b|london"),
           ("印度", "india"), ("韩国", "korea"), ("澳大利亚", "australia"), ("新兴市场", "emerging market"),
           ("全球", "global|worldwide|international market|cross.country")]
METHODS = [("机器学习","machine learning"), ("神经网络","neural net|deep learning"), ("强化学习","reinforcement learning"),
           ("语言模型",r"language model|\bllms?\b"), ("蒙特卡洛","monte carlo"), ("面板数据","panel data"),
           ("工具变量","instrumental variable"), ("事件研究","event stud"), ("双重差分","difference.in.difference"),
           ("贝叶斯方法","bayesian"), ("随机控制","stochastic control"), ("数值模拟","simulation"),
           ("回归","regression"), ("高频数据","tick.by.tick|high.frequency data"), ("订单簿","order book"),
           ("主成分","principal component"), ("校准","calibrat"), ("优化","optimiza|optimisa")]
CHECKS = [("样本外","out.of.sample"),("交易成本","transaction costs?|trading costs?"),("实证","empirical"),
          ("稳健性","robustness"),("基准","benchmark"),("误差界","error bound"),("收敛","convergence"),
          ("复现材料","replication (data|package|code)|publicly available code")]

def clean(t):
    return " ".join(html.unescape(re.sub("<[^>]+>", " ", t or "")).split())

def matches(table, text):
    return [tag for tag, regex in table if re.search(regex, text, re.I)]

def classify(title, abstract, key):
    corpus = title + " " + abstract
    result = {}
    for part in (title, abstract):
        for topic, track, pattern in TOPICS:
            if re.search(pattern, part, re.I):
                result = dict(topic=topic, track=track)
                break
        if result:
            break
    for field, table in (("market", MARKETS), ("asset", ASSETS)):
        result[field] = next(iter(matches(table, title) or matches(table, abstract)), "未识别")
    if key == "HKEX":
        result.update(market="中国香港", topic="市场规则与监管", track="待分")
    if key == "BOJ" and result["market"] == "未识别":
        result["market"] = "日本"
    methods = matches(METHODS, corpus)[:4]
    hints = matches(CHECKS, corpus)[:4]
    # Triage by visibility, relevance and concrete evidence cues, never investment quality.
    priority = int(key not in {"arXiv", "NBER", "BOJ", "BIS", "ECB", "FEDS", "HKEX", "RBA"})
    priority += int("topic" in result) * 2 + int(bool(methods)) + min(2, len(hints))
    return dict({"topic": "其他研究", "track": "待分"}, **result,
                methods=methods, hints=hints, priority=priority, abstract=bool(abstract))

def endpoint(source):
    key, _, address, _ = source
    if address.startswith("https://"):
        return address
    kind = "prefixes" if key == "NBER" else "journals"
    fields = "DOI,title,author,published-online,published,container-title,abstract,type,update-to"
    return (f"https://api.crossref.org/{kind}/{address}/works?sort=created&order=desc"
            f"&rows={100 if key == 'NBER' else 40}&select={fields}")

def request(url):
    command = ["curl", "-q", "--location", "--proto", "=https", "--compressed", "--fail",
               "--silent", "--show-error", "--connect-timeout", "10", "--max-time", "30",
               "--max-filesize", "8000000", "-A", "QuantAtlas/1.0 (+https://github.com/Sebastian-Bian/quant-research-observatory)", url]
    return subprocess.run(command, capture_output=True, check=True, timeout=45).stdout

def date_parts(p):
    bits = p.get("date-parts", [[]])[0]
    return "-".join(f"{b:02d}" for b in bits if b)

def crossref(raw, key):
    items = json.loads(raw)["message"]["items"]
    if not items:
        raise ValueError("empty response")
    for w in items:
        if w.get("type") not in ("journal-article", "report", "posted-content", "monograph", "book-chapter"):
            continue
        doi = w["DOI"].lower()
        if key == "NBER" and not doi.startswith("10.3386/w"):
            continue
        if not w.get("title"):
            continue
        title = clean(w["title"][0])
        if w.get("update-to") or re.search(r"^(erratum|correction|corrigendum|retract|withdraw|editorial|front matter|issue information|index to|cover image|back matter|announcement|contents\b|referees|list of reviewers|acknowledg)", title, re.I):
            continue
        when = date_parts(w.get("published-online") or w.get("published") or {})
        names = ", ".join(clean(a.get("given","") + " " + a.get("family", a.get("name",""))) for a in w.get("author", []))
        yield (title, when, "https://doi.org/" + doi, names, clean(w.get("abstract")), doi)

def feed(raw, key):
    if b'<!ENTITY' in raw.upper():
        raise ValueError("unsupported XML")
    if key == "ECB":
        # Some ECB descriptions contain an unescaped ampersand (e.g. "R&D").
        raw = re.sub(rb"&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[\da-fA-F]+;)", b"&amp;", raw)
    tree = ET.fromstring(raw)
    for e in tree.iter():
        e.tag = e.tag.split("}")[-1]
    if tree.tag not in ("rss", "RDF", "feed"):
        raise ValueError("not a feed")
    entries = tree.findall(".//item") + tree.findall(".//entry")
    if not entries:
        raise ValueError("no entries")
    for e in entries:
        title = clean(e.findtext("title"))
        if key == "arXiv":
            url = e.findtext("id")
            names = ", ".join(clean(a.text) for a in e.findall("author/name"))
            abstract = clean(e.findtext("summary"))
            when = e.findtext("published","")[:10]
        else:
            url = e.findtext("link") or e.findtext("guid")
            names = ", ".join(clean(a.text) for a in e.findall("creator"))
            abstract = clean(e.findtext("description"))
            when = e.findtext("date","")[:10]
            if not when and e.findtext("pubDate"):
                try:
                    when = parsedate_to_datetime(e.findtext("pubDate")).date().isoformat()
                except ValueError:
                    when = e.findtext("pubDate")[:10]
        if url:
            yield (title, when, url.strip().replace("http://","https://",1), names, abstract, "")

def records(raw, source, today):
    key = source[0]
    parse = feed if source[2].startswith("https:") else crossref
    for title, when, url, names, abstract, doi in parse(raw, key):
        if not title or not re.fullmatch(r"\d{4}(-\d\d){0,2}", when) or when > today or not url.startswith("https://"):
            continue
        if int(when[:4]) < int(today[:4])-2:
            continue
        try:
            date.fromisoformat(when + "-01" * (2 - when.count("-")))
            if not urlparse(url).hostname or re.search(r"\s", url):
                continue
        except ValueError:
            continue
        if title == abstract:
            abstract = ""
        ref = re.sub(r"v\d+$","", url) if key == "arXiv" else url
        if key == "BOJ":
            ref += when  # Some bulletins have stable links but new content.
        uid = hashlib.sha256(ref.encode()).hexdigest()[:18]
        yield dict(id=uid, source=key, date=when, title=title, url=url, authors=names,
                   doi=doi, **classify(title, abstract, key))

def merge(old, fresh, stamp):
    items = {row["id"]:row for row in old}
    for row in fresh:
        row["seen"] = items.get(row["id"], {}).get("seen", stamp)
        items[row["id"]] = row
    counts, out = {}, []
    for row in sorted(items.values(),key=lambda p:(p["date"],p["priority"],p["id"]),reverse=True):
        key = row["source"]
        counts[key] = counts.get(key, 0)+1
        if counts[key] <= (250 if key=="arXiv" else 100):
            out.append(row)
    return out

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="+", choices=[s[0] for s in SOURCES])
    args = parser.parse_args()
    previous = json.loads(SNAPSHOT.read_text()) if SNAPSHOT.exists() else {}
    health = previous.get("health", {})
    pending = [s for s in SOURCES if not args.only or s[0] in args.only]
    fresh = []
    stamp = datetime.now(timezone.utc).isoformat(timespec="seconds")
    for attempt in range(2):
        retry = []
        for source in pending:
            key = source[0]
            try:
                rows = list(records(request(endpoint(source)), source, stamp[:10]))
                if not rows:
                    raise ValueError("no usable records")
            except (subprocess.SubprocessError, ET.ParseError, ValueError, KeyError, IndexError, TypeError, AttributeError) as exc:
                health[key] = dict(ok=False, checked=stamp, last=health.get(key,{}).get("last"), error=type(exc).__name__)
                print(f"{key} unavailable: {exc}",flush=True)
                retry.append(source)
            else:
                health[key] = dict(ok=True, checked=stamp, last=stamp, count=len(rows))
                fresh.extend(rows)
                print(f"{key}: {len(rows)}",flush=True)
            time.sleep(0.85)
        pending = retry
        if not pending:
            break
        time.sleep(4)
    out = dict(checked=stamp, health=health, items=merge(previous.get("items",[]),fresh,stamp))
    tmp = SNAPSHOT.with_suffix(".tmp")
    tmp.write_text(json.dumps(out,ensure_ascii=False,indent=1)+"\n")
    tmp.replace(SNAPSHOT)
    if not fresh:
        raise SystemExit("All selected feeds failed. Kept the previous entries.")

if __name__ == "__main__":
    main()
