"""Validate research cards and build a portable, dependency-free GitHub Pages site."""
from pathlib import Path
import json
import re
import shutil
import xml.etree.ElementTree as ET
from urllib.parse import urlparse
from datetime import date

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
PUBLIC = ROOT / "dist"
HOME = "https://sebastian-bian.github.io/quant-research-observatory/"
WEIGHTS = [20,25,25,15,15]
KEYS = "id title zh date authors venue url status track market asset topic question baseline method delta limit use test locator scope why".split()

def read(name):
    return json.loads((DATA/(name+".json")).read_text())

def grade(card):
    s = card["scores"]
    if len(s) != 5 or any(type(v) is not int or v not in range(5) for v in s):
        raise ValueError("Invalid scores")
    score = (sum(a*b for a,b in zip(WEIGHTS,s))+2)//4
    if card.get("hold"):
        return score, "暂停使用"
    if score >= 75 and card["scope"] == "全文" and min(s[1:]) >= 2:
        return score, "立项复核"
    return score, "优先精读" if score >=55 else "背景跟踪"

def validate(cards):
    ids, dois = set(), set()
    for p in cards:
        if any(not isinstance(p.get(k), str) or not p[k].strip() for k in KEYS):
            raise ValueError(f"Incomplete card {p.get('id')}")
        if not re.fullmatch("[a-z0-9-]+", p["id"]) or p["id"] in ids:
            raise ValueError(p["id"])
        if "evidenceUrl" in p:
            u = urlparse(p["evidenceUrl"])
            if u.scheme != "https" or not u.hostname:
                raise ValueError("Invalid evidence URL")
        ids.add(p["id"])
        doi = p["doi"].lower()
        if doi:
            if doi in dois or not doi.startswith("10."):
                raise ValueError(doi)
            dois.add(doi)
        if p["scope"] not in ("摘要","全文") or p["track"] not in ("P","Q","交叉"):
            raise ValueError(p["id"])
        if not re.fullmatch(r"\d{4}(-\d\d){0,2}", p["date"]):
            raise ValueError(p["date"])
        date.fromisoformat(p["date"]+"-01"*(2-p["date"].count("-")))
        p["score"],p["level"] = grade(p)
    return dois

def diagnosis():
    md = (ROOT / "docs/learning.md").read_text()
    pairs = re.findall(r"^\| ([A-F] · .+?) \| (.+?) \| (.+?) \|$",md,re.M)
    answers = re.findall(r"^- \*\*[A-F]\*\* (.+)$",md,re.M)
    if len(pairs) != 6 or len(answers) != 6:
        raise ValueError("Missing diagnostic questions")
    def plain(s):
        return s.replace("$","").replace(r"\approx"," ≈ ").replace(r"\%","%").replace("^{100}","¹⁰⁰").replace(r"\log_2","log₂").replace("^2","²")
    return [list(map(plain, (*q,a))) for q,a in zip(pairs,answers)]

def assemble():
    cards = read("p")+read("q")+read("spotlight")
    for extra in sorted((DATA/"reviews").glob("*.json")):
        cards.extend(json.loads(extra.read_text()))
    covered = validate(cards)
    feed = read("inbox")
    sources = []
    for key,name,address,focus in read("sources"):
        kind = {"arXiv":"预印本","NBER":"工作论文","FEDS":"机构研究","BIS":"机构研究","ECB":"机构研究","BOJ":"机构动态","RBA":"机构研究","HKEX":"监管公告"}.get(key,"期刊题录")
        link = "https://api.crossref.org/journals/"+address if not address.startswith("https:") else address
        if key=="NBER": link="https://www.nber.org/papers"
        if key=="arXiv": link="https://arxiv.org/list/q-fin/recent"
        sources.append(dict(key=key,name=name,focus=focus,kind=kind,url=link,**feed["health"].get(key,{})))
    known = {s["key"] for s in sources}
    items = [p for p in feed["items"] if p["source"] in known and p["doi"].lower() not in covered]
    seen = set()
    manual = read("manual")
    for p in cards+items+sources+manual:
        if urlparse(p["url"]).scheme != "https" or not urlparse(p["url"]).hostname:
            raise ValueError(p["url"])
        if "id" in p:
            if not re.fullmatch("[a-z0-9-]+",p["id"]) or p["id"] in seen:
                raise ValueError(p["id"])
            seen.add(p["id"])
    return dict(cards=cards, sources=sources, items=items, synced=feed["checked"], manual=manual,
                units=read("learning"), quiz=diagnosis(), weights=WEIGHTS)

def rss(items):
    root = ET.Element("rss",version="2.0")
    channel = ET.SubElement(root,"channel")
    for field, value in [("title","Quant Atlas · 量化金融前沿"),("link",HOME),("description","期刊、机构与预印本新收录。题录待核查，附原文链接。")]:
        ET.SubElement(channel,field).text = value
    for p in sorted(items,key=lambda x:(x.get("seen",""),x["date"],x["priority"]), reverse=True)[:80]:
        entry = ET.SubElement(channel,"item")
        ET.SubElement(entry,"title").text = "["+p["source"]+"] "+p["title"]
        ET.SubElement(entry,"link").text = p["url"]
        ET.SubElement(entry,"guid",isPermaLink="false").text = p["id"]
        ET.SubElement(entry,"description").text = p["date"]+" · "+p["topic"]+" · "+p["authors"]
    ET.ElementTree(root).write(PUBLIC/"feed.xml",encoding="utf-8",xml_declaration=True)

def main():
    data = assemble()
    shutil.copytree(ROOT/"site", PUBLIC, dirs_exist_ok=True)
    (PUBLIC/"dataset.js").write_text("window.ATLAS="+json.dumps(data,ensure_ascii=False,separators=(",",":")).replace("<",r"\u003c")+";\n")
    (PUBLIC/".nojekyll").touch()
    rss(data["items"])
    print({k:len(v) for k,v in data.items() if isinstance(v,list)})

if __name__=="__main__":
    main()
