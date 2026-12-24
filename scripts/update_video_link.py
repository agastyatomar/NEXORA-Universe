#!/usr/bin/env python3
"""Replace one concept's primary YouTube video with a link supplied by the user.

Usage:
  python scripts/update_video_link.py 3 https://www.youtube.com/watch?v=XXXXXXXXXXX
  python scripts/update_video_link.py html XXXXXXXXXXX
  python scripts/update_video_link.py 3 XXXXXXXXXXX "Optional custom summary line"

Updates youtube.json, catalog.json, concept packs (data + web), description
cache, and rebuilds NEXORA-120-concepts-video-list.txt automatically.
"""
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "nexora_universe" / "data"
WEB = ROOT / "nexora_universe" / "web"
CACHE = ROOT / "scripts" / ".yt_descriptions.json"


def vid_of(s):
    m = re.search(r"(?:v=|youtu\.be/|/embed/)([A-Za-z0-9_-]{11})", s)
    return m.group(1) if m else (s.strip() if re.fullmatch(r"[A-Za-z0-9_-]{11}", s.strip()) else None)


def fetch_meta(vid):
    cmd = [sys.executable, "-m", "yt_dlp", "--skip-download", "--dump-single-json", "--no-playlist",
           f"https://www.youtube.com/watch?v={vid}"]
    for attempt in range(3):
        try:
            out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL, timeout=45)
            d = json.loads(out)
            if d.get("title"):
                sec = int(d.get("duration") or 0)
                h, rem = divmod(sec, 3600)
                m, s = divmod(rem, 60)
                return {
                    "id": vid,
                    "title": d["title"].strip(),
                    "channel": (d.get("channel") or d.get("uploader") or "YouTube").strip(),
                    "durationSec": sec,
                    "durationLabel": f"{h}h {m:02d}m" if h else f"{m}m {s:02d}s",
                    "url": f"https://www.youtube.com/watch?v={vid}",
                    "embed": f"https://www.youtube-nocookie.com/embed/{vid}",
                    "thumbnail": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
                    "language": "Hindi / Hinglish" if "hindi" in d["title"].lower() else "English",
                    "verified": True,
                    "custom": True,
                }, (d.get("description") or "").strip()
        except Exception:
            pass
    # oEmbed fallback for title/channel
    try:
        with urllib.request.urlopen(f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json", timeout=12) as r:
            o = json.load(r)
        return {
            "id": vid, "title": o.get("title", "YouTube lesson"), "channel": o.get("author_name", "YouTube"),
            "durationSec": 0, "durationLabel": "full video", "url": f"https://www.youtube.com/watch?v={vid}",
            "embed": f"https://www.youtube-nocookie.com/embed/{vid}",
            "thumbnail": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg", "language": "English",
            "verified": True, "custom": True,
        }, ""
    except Exception as e:
        raise SystemExit(f"Could not verify YouTube video {vid}: {e}")


def dump(path, obj):
    Path(path).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main():
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    key, link = sys.argv[1], sys.argv[2]
    custom_summary = " ".join(sys.argv[3:]) if len(sys.argv) > 3 else None
    vid = vid_of(link)
    if not vid:
        raise SystemExit("Could not read a YouTube video ID from: " + link)

    cat = json.load(open(DATA / "catalog.json", encoding="utf-8"))
    tracks = sorted(cat["tracks"], key=lambda t: t["seq"])
    match = None
    if key.isdigit():
        match = next((t for t in tracks if t["seq"] == int(key)), None)
    else:
        match = next((t for t in tracks if t["id"] == key.lower() or t["name"].lower() == key.lower()), None)
    if not match:
        raise SystemExit(f"Concept not found: {key}")
    cid = match["id"]
    print(f"Updating #{match['seq']} {match['name']} → {vid}")
    meta, desc = fetch_meta(vid)
    print(f"  Verified: {meta['title']} — {meta['channel']} ({meta['durationLabel']})")

    for yp in (DATA / "youtube.json", WEB / "data" / "youtube.json"):
        y = json.load(open(yp, encoding="utf-8"))
        old = y["byId"][cid]["primary"]
        meta.setdefault("previousPrimary", old["url"] if old else None)
        y["byId"][cid]["primary"] = meta
        dump(yp, y)

    for c in (DATA / "concepts" / f"{cid}.json", WEB / "data" / "concepts" / f"{cid}.json"):
        q = json.load(open(c, encoding="utf-8"))
        q["youtube"] = json.load(open(DATA / "youtube.json", encoding="utf-8"))["byId"][cid]
        dump(c, q)

    for cp in (DATA / "catalog.json", WEB / "data" / "catalog.json"):
        cc = json.load(open(cp, encoding="utf-8"))
        for t in cc["tracks"]:
            if t["id"] == cid:
                t["youtubeId"] = meta["id"]
                t["youtubeTitle"] = meta["title"]
                t["youtubeChannel"] = meta["channel"]
                t["youtubeDuration"] = meta["durationLabel"]
        dump(cp, cc)

    if custom_summary or desc:
        cache = json.load(open(CACHE, encoding="utf-8")) if CACHE.exists() else {}
        if custom_summary:
            cache[vid] = custom_summary
        elif desc:
            cache[vid] = desc
        dump(CACHE, cache)

    subprocess.check_call([sys.executable, str(ROOT / "scripts" / "build_concept_video_list.py")])
    print("Done. TXT, app data and catalog updated.")


if __name__ == "__main__":
    main()
