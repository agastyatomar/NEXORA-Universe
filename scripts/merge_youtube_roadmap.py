#!/usr/bin/env python3
"""Merge the 120-concept YouTube Roadmap XLSX into NEXORA Universe.

Matches by concept name (not row number, because the XLSX and the app ladder
use different phase ordering), then updates:
  - youtube.json (primary = roadmap video, alternate = previously curated pick)
  - concept packs (videoTheory, YouTube summary, topics, theme colour)
  - catalog.json (youtubeId/Title/Channel/Duration, colour)
  - .yt_descriptions.json (real deep technical video summary for the TXT)
  - rebuilds NEXORA-120-concepts-video-list.txt

Usage:
  python scripts/merge_youtube_roadmap.py [path/to/Nexora_Universe_120_Concepts_YouTube_Roadmap.xlsx]
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "nexora_universe" / "data"
WEB = ROOT / "nexora_universe" / "web"
CACHE = ROOT / "scripts" / ".yt_descriptions.json"
DEFAULT_XLSX = Path("/storage/emulated/0/Download/Nexora_Universe_120_Concepts_YouTube_Roadmap.xlsx")


def norm(s):
    s = str(s or "").lower().replace("&", "and").replace("’", "'").replace("—", " ")
    s = re.sub(r"[^a-z0-9+# ]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def dump(p, obj):
    Path(p).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def vid_of(link):
    m = re.search(r"(?:v=|youtu\.be/|/embed/)([A-Za-z0-9_-]{11})", str(link or ""))
    return m.group(1) if m else ""


def main():
    xlsx = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_XLSX
    if not xlsx.exists():
        raise SystemExit(f"Roadmap XLSX not found: {xlsx}")
    from openpyxl import load_workbook
    ws = load_workbook(xlsx)["120 Concepts Master"]
    rows = []
    for row in ws.iter_rows(min_row=5, max_row=300, values_only=True):
        if not isinstance(row[0], int):
            continue
        rows.append({
            "sn": row[0], "phase": row[1], "name": row[2], "levels": row[3],
            "desc": row[4], "yt_title": row[5], "channel": row[6], "scope": row[7],
            "link": row[8], "duration": row[9], "topics": row[10], "summary": row[11],
        })
    by = {norm(r["name"]): r for r in rows}
    cat = json.load(open(DATA / "catalog.json", encoding="utf-8"))
    tracks = sorted(cat["tracks"], key=lambda t: t["seq"])

    ypaths = (DATA / "youtube.json", WEB / "data" / "youtube.json")
    y = json.load(open(ypaths[0], encoding="utf-8"))
    cache = json.load(open(CACHE, encoding="utf-8")) if CACHE.exists() else {}
    matched = 0

    for t in tracks:
        n = norm(t["name"])
        r = by.get(n)
        if not r:
            for k, v in by.items():
                if n in k or k in n:
                    r = v
                    break
        if not r:
            print("  WARNING: no roadmap row for", t["name"])
            continue
        matched += 1
        cid = t["id"]
        vid = vid_of(r["link"])
        if not vid:
            continue
        old = y["byId"].get(cid, {})
        pr = old.get("primary") or {}
        alt = old.get("alternate")
        # keep previous curated primary as alternate if distinct
        if pr.get("id") and pr["id"] != vid and not alt:
            alt = pr
        new_pr = {
            "id": vid,
            "title": str(r["yt_title"] or pr.get("title") or t["name"]).strip(),
            "channel": str(r["channel"] or pr.get("channel") or "YouTube").strip(),
            "durationSec": pr.get("durationSec", 0) if pr.get("id") == vid else 0,
            "durationLabel": str(r["duration"] or pr.get("durationLabel") or "full course").strip(),
            "scope": str(r["scope"] or "Complete Course").strip(),
            "url": f"https://www.youtube.com/watch?v={vid}",
            "embed": f"https://www.youtube-nocookie.com/embed/{vid}",
            "thumbnail": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
            "language": "Hindi / Hinglish" if "hindi" in str(r["yt_title"]).lower() else "English",
            "verified": True,
            "roadmap": True,
            "summary": str(r["summary"] or "").strip(),
            "topics": [x.strip() for x in re.split(r",\s*", str(r["topics"] or "")) if x.strip()],
        }
        y["byId"][cid] = {"query": old.get("query", ""), "primary": new_pr, "alternate": alt if alt and alt.get("id") != vid else None}
        if new_pr["summary"]:
            cache[vid] = new_pr["summary"]

        # concept packs (data + web)
        for cpath in (DATA / "concepts" / f"{cid}.json", WEB / "data" / "concepts" / f"{cid}.json"):
            if not cpath.exists():
                continue
            pack = json.load(open(cpath, encoding="utf-8"))
            pack["youtube"] = y["byId"][cid]
            pack["videoTheory"] = {
                "summary": new_pr["summary"],
                "roadmapDescription": str(r["desc"] or "").strip(),
                "keyTopics": new_pr["topics"],
                "videoScope": new_pr["scope"],
                "colour": t.get("color", "#0f766e"),
                "phase": str(r["phase"] or "").strip(),
            }
            dump(cpath, pack)

    for yp in ypaths:
        dump(yp, y)
    dump(CACHE, cache)

    for cpath in (DATA / "catalog.json", WEB / "data" / "catalog.json"):
        cc = json.load(open(cpath, encoding="utf-8"))
        for t in cc["tracks"]:
            pr = y["byId"].get(t["id"], {}).get("primary")
            if pr:
                t["youtubeId"] = pr["id"]
                t["youtubeTitle"] = pr["title"]
                t["youtubeChannel"] = pr["channel"]
                t["youtubeDuration"] = pr["durationLabel"]
        dump(cpath, cc)

    print(f"Merged {matched}/120 roadmap videos + deep technical theory into app data.")
    subprocess.check_call([sys.executable, str(ROOT / "scripts" / "build_concept_video_list.py")])


if __name__ == "__main__":
    main()
