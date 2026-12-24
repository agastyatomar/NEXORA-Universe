#!/usr/bin/env python3
"""Build the single master TXT of all 120 concepts with real YouTube links,
video summary, and everything to learn from each concept.

Output:
  - NEXORA-120-concepts-video-list.txt (repo root)
  - nexora_universe/web/NEXORA-120-concepts-video-list.txt (served by `nexora`)

Descriptions are fetched once and cached in scripts/.yt_descriptions.json so
rebuilding after a user supplies new video links is instant.
"""
import concurrent.futures
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "nexora_universe" / "data"
WEB = ROOT / "nexora_universe" / "web"
YTDLP = sys.executable
CACHE = ROOT / "scripts" / ".yt_descriptions.json"
OUT = ROOT / "NEXORA-120-concepts-video-list.txt"
WEB_OUT = WEB / "NEXORA-120-concepts-video-list.txt"


def load_cache():
    try:
        return json.loads(CACHE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def fetch_desc(vid):
    import time
    for attempt in range(3):
        try:
            out = subprocess.check_output(
                [YTDLP, "--skip-download", "--dump-single-json", "--no-playlist", f"https://www.youtube.com/watch?v={vid}"],
                stderr=subprocess.DEVNULL, timeout=45,
            )
            d = json.loads(out)
            desc = (d.get("description") or "").strip()
            if desc:
                return vid, desc
        except Exception:
            pass
        time.sleep(1 + attempt * 2)
    return vid, ""


def clean_summary(desc, fallback):
    if not desc:
        return fallback
    lines = []
    for raw in desc.splitlines():
        s = raw.strip()
        if not s:
            continue
        if re.match(r"^(https?://|\d{1,2}:\d{2}|[⭐️✏️💻❤️🔔📌]|Course Contents|Chapters|Timestamps|Subscribe|Code:|Join|Support)", s, re.I):
            continue
        if len(s) < 35 or len(s) > 1000:
            continue
        lines.append(s)
        if sum(len(x) for x in lines) >= 320:
            break
    text = " ".join(lines) if lines else fallback
    text = re.sub(r"\s+", " ", text).strip()
    return text[:700]


def main():
    catalog = json.load(open(DATA / "catalog.json", encoding="utf-8"))
    yt = json.load(open(DATA / "youtube.json", encoding="utf-8"))
    tracks = sorted(catalog["tracks"], key=lambda t: t["seq"])
    cache = load_cache()
    vids = [yt["byId"][t["id"]]["primary"]["id"] for t in tracks if yt["byId"].get(t["id"], {}).get("primary")]
    todo = [v for v in vids if v not in cache]
    if todo:
        print(f"Fetching descriptions for {len(todo)} videos…", flush=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
            for vid, desc in ex.map(fetch_desc, todo):
                cache[vid] = desc
        CACHE.write_text(json.dumps(cache, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")

    lines = []
    A = lines.append
    A("=" * 88)
    A("  NEXORA UNIVERSE  —  120 CONCEPTS · VIDEO LINKS + SUMMARY + WHAT TO LEARN")
    A("=" * 88)
    A("  Built by Aadi · @agastyatomar · https://github.com/agastyatomar/NEXORA-Universe")
    A("  Local app: run `nexora` → open this file at /NEXORA-120-concepts-video-list.txt")
    A("")
    A("  HOW TO REPLACE A VIDEO LINK")
    A("  Send me: <concept number or name> + <your YouTube link>")
    A("  Example: 'Replace #3 HTML with https://www.youtube.com/watch?v=XXXXXXXXXXX'")
    A("  I will update THIS txt with your link, its real video summary, and the full")
    A("  'What to learn' checklist for that concept — plus the app's video player.")
    A("")
    A("  Each entry contains: Primary/Alternate video links, real video summary,")
    A("  concept summary, everything to learn (topics + objectives), hands-on levels,")
    A("  key example, prerequisite, and the exact next CLI command.")
    A("=" * 88)
    A("")

    for t in tracks:
        cid = t["id"]
        pack = json.load(open(DATA / "concepts" / f"{cid}.json", encoding="utf-8"))
        y = yt["byId"].get(cid, {})
        pr = y.get("primary")
        alt = y.get("alternate")
        desc = cache.get(pr["id"], "") if pr else ""
        theory = pack.get("videoTheory") or {}
        vsum = (pr.get("summary") or theory.get("summary") or clean_summary(desc, pack.get("summary", ""))).strip()
        vsum = re.sub(r"\s+", " ", vsum)[:700]
        vtopics = (pr.get("topics") or theory.get("keyTopics") or [])
        topics = list(dict.fromkeys(pack.get("topics", []) + vtopics))
        objectives = pack.get("objectives", [])
        prereq = pack.get("prerequisites", [])
        code = (pack.get("codeExample") or "").strip().replace("\n", " ⏎ ")
        if len(code) > 150:
            code = code[:147] + "…"

        A("-" * 88)
        A(f"#{t['seq']:03d}  {t['name']}   [{cid}]")
        A(f"       Phase {t['phase']} · {t['category']} · Priority {t.get('priority','-')} · {pack.get('plannedLevels', t.get('levels'))} levels")
        if pr:
            A(f"       PRIMARY VIDEO : {pr['title']}")
            A(f"                       {pr['channel']} · {pr['durationLabel']} · {pr['language']}")
            A(f"       VIDEO LINK    : {pr['url']}")
            A(f"       VIDEO SCOPE   : {pr.get('scope','Complete Course')} · Concept colour {t.get('color','#0f766e')}")
            A(f"       VIDEO SUMMARY : {vsum}")
        if vtopics:
            A(f"       VIDEO TOPICS  : {', '.join(vtopics)}")
        if alt:
            A(f"       ALTERNATE VID : {alt['title']} ({alt['channel']} · {alt['durationLabel']})")
            A(f"       ALT LINK      : {alt['url']}")
        A(f"       CONCEPT SUMMARY : {pack.get('summary','')}")
        A(f"       WHY IT MATTERS  : {pack.get('whyItMatters','')}")
        A("       WHAT TO LEARN (ALL TOPICS):")
        for i, x in enumerate(topics, 1):
            A(f"         {i:02d}. {x}")
        if objectives:
            A("       BY THE END YOU MUST BE ABLE TO:")
            for x in objectives:
                A(f"         ✓ {x}")
        A(f"       PREREQUISITE : {', '.join(prereq) if prereq else 'None — start here'}")
        A(f"       KEY EXAMPLE  : {code}")
        A(f"       HANDS-ON     : {len(pack.get('levels',[]))} interactive levels · live lab · quiz · offline 25s lesson")
        if pack.get("nextId"):
            A(f"       NEXT COMMAND : nexora install {pack['nextId']}   ({pack.get('nextName','')})")
        A("")

    A("=" * 88)
    A(f"  TOTAL: {len(tracks)} concepts · {sum(t.get('levels',0) for t in tracks)}+ planned levels")
    A(f"  Verified YouTube lessons: {sum(1 for t in tracks if yt['byId'].get(t['id'],{}).get('primary'))} primary + "
      f"{sum(1 for t in tracks if yt['byId'].get(t['id'],{}).get('alternate'))} alternate")
    A("  Send your own YouTube link for any concept number above and I will replace it")
    A("  with summary + full learning checklist in this exact file.")
    A("=" * 88)

    text = "\n".join(lines) + "\n"
    OUT.write_text(text, encoding="utf-8")
    WEB_OUT.write_text(text, encoding="utf-8")
    print(f"Wrote {OUT.name}: {len(text):,} bytes, {len(lines):,} lines, {len(tracks)} concepts")


if __name__ == "__main__":
    main()
