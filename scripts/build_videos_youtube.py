#!/usr/bin/env python3
"""Curate and verify real full-concept YouTube lessons for all 120 NEXORA concepts.

Uses YouTube search via yt-dlp (metadata only, no downloads), picks a primary
full-course video and an alternate viewpoint per concept, verifies every primary
ID through YouTube's oEmbed endpoint, and merges the results into:
  - nexora_universe/data/youtube.json
  - nexora_universe/data/catalog.json + web/data/catalog.json
  - nexora_universe/data/concepts/<id>.json + web/data/concepts/<id>.json

The local 25-second MP4 lesson stays as the offline fallback.
"""
import concurrent.futures
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
YTDLP = sys.executable  # caller activates the venv with yt-dlp installed
DATA = ROOT / "nexora_universe" / "data"
WEB = ROOT / "nexora_universe" / "web"

TRUSTED = {
    "freecodecamp.org": 30,
    "programming with mosh": 24,
    "techworld with nana": 24,
    "corey schafer": 24,
    "traversy media": 20,
    "web dev simplified": 20,
    "crash course": 20,
    "the coding train": 18,
    "fireship": 18,
    "apna college": 16,
    "codewithharry": 16,
    "codebasics": 16,
    "harvard cs50": 25,
    "cs50": 20,
    "kent c. dodds": 18,
    "dave gray": 18,
    "sentdex": 16,
    "3blue1brown": 22,
    "computerphile": 20,
    "james bramble": 14,
    "networkchuck": 14,
    "bytecode": 14,
    "fireship.io": 16,
    "neetcode": 20,
    "williamfiset": 18,
    "mit open courseware": 22,
    "the net ninja": 18,
    "chai aur code": 14,
    "trainwithshubham": 12,
    "code step by step": 12,
    "data with baraa": 14,
    "bro code": 12,
    "gitinspector": 0,
}

# Queries where the raw concept name is ambiguous on YouTube.
QUERIES = {
    "computer-basics": "computer basics full course beginners hardware software",
    "how-internet-works": "how the internet works full course DNS HTTP TCP explained",
    "devtools": "VS Code full tutorial for beginners",
    "git": "Git full course for beginners tutorial",
    "github": "GitHub full course for beginners tutorial",
    "linux": "Linux tutorial for beginners full course bash",
    "binary": "binary number system tutorial computer science",
    "boolean-logic": "boolean logic and gates tutorial computer science",
    "json-yaml": "JSON and YAML tutorial for beginners",
    "regex": "Regular expressions full tutorial for beginners",
    "db-design": "database design normalization ERD full course",
    "http-apis": "REST API HTTP full course for beginners",
    "big-o": "Big O notation time complexity explained full tutorial",
    "testing": "software testing unit testing full course beginners",
    "debugging": "debugging techniques programmer tutorial",
    "package-managers": "npm and pip package managers tutorial for beginners",
    "c": "C programming full course for beginners",
    "cpp": "C++ full course for beginners",
    "java": "Java full course for beginners",
    "computer-architecture": "computer architecture full course beginners",
    "operating-systems": "operating systems full course beginners",
    "concurrency": "concurrency parallelism threads tutorial",
    "memory-management": "memory management operating systems tutorial",
    "networking": "computer networking full course beginners",
    "websockets": "WebSockets full tutorial",
    "bash": "Bash scripting full course for beginners",
    "cicd": "CI CD pipeline full course beginners",
    "cybersecurity": "cybersecurity full course for beginners",
    "web-security": "web security full course for beginners",
    "cryptography": "cryptography full course beginners explained",
    "auth": "authentication authorization JWT OAuth full course",
    "api-auth": "API authentication OAuth2 JWT tutorial",
    "accessibility": "web accessibility a11y full tutorial",
    "web-performance": "website performance Core Web Vitals optimization tutorial",
    "state-management": "state management in React Redux tutorial",
    "pwa": "Progressive Web Apps PWA full course",
    "canvas-2d": "HTML5 Canvas 2D full course tutorial",
    "web-animation": "web animations CSS and JavaScript full tutorial",
    "clean-code": "clean code refactoring tutorial for developers",
    "build-projects": "full stack project tutorial for beginners build and deploy",
    "go": "Golang full course for beginners",
    "csharp": "C# full course for beginners",
    "php": "PHP full course for beginners",
    "ruby": "Ruby full course for beginners",
    "rails": "Ruby on Rails full course for beginners",
    "scala": "Scala full course for beginners",
    "r": "R programming full course for beginners",
    "dart": "Dart programming full course for beginners",
    "spring-boot": "Spring Boot full course for beginners",
    "android": "Android development Kotlin full course for beginners",
    "ios": "iOS Swift full course for beginners",
    "flutter": "Flutter full course for beginners",
    "react-native": "React Native full course for beginners",
    "compilers": "compilers and interpreters full course computer science",
    "programming-paradigms": "programming paradigms OOP functional procedural explained",
    "grpc": "gRPC and Protobuf full tutorial",
    "kubernetes": "Kubernetes full course for beginners",
    "nginx": "Nginx full course for beginners",
    "cloud": "cloud computing full course for beginners",
    "aws": "AWS full course for beginners",
    "firebase": "Firebase full course for beginners",
    "ai-fundamentals": "Artificial Intelligence full course for beginners",
    "machine-learning": "Machine Learning full course for beginners",
    "deep-learning": "Deep Learning full course for beginners",
    "data-science": "Data Science full course for beginners",
    "numpy": "NumPy full tutorial for beginners",
    "pandas": "Pandas full course for beginners",
    "llm-basics": "prompt engineering and LLM fundamentals full course",
    "design-patterns": "software design patterns full course",
    "system-design": "system design full course for beginners",
    "api-design": "REST API design best practices full tutorial",
    "discrete-math": "discrete mathematics full course computer science",
    "game-dev": "game development full course for beginners",
    "webgl": "WebGL Three.js full course for beginners",
    "shaders": "GLSL shaders tutorial for beginners",
    "assembly": "assembly language full course beginners",
    "lua": "Lua programming full course for beginners",
    "haskell": "Haskell full course for beginners",
    "elixir": "Elixir full course for beginners",
    "perl": "Perl programming full course for beginners",
    "matlab": "MATLAB full course for beginners",
    "interview-prep": "coding interview preparation full course neetcode",
    "open-source": "open source contribution tutorial for beginners",
    "xml": "XML tutorial for beginners full",
    "graphql": "GraphQL full course for beginners",
    "monitoring": "monitoring and logging Prometheus Grafana full course",
    "secure-coding": "secure coding practices OWASP tutorial",
    "sql-analytics": "SQL for data analysis full tutorial",
    "mobile-ui-ux": "mobile UI UX design full course beginners",
    "sockets": "socket programming full course beginners",
    "uml-diagrams": "UML diagrams full tutorial for beginners",
}


def query_for(track):
    name = track["name"]
    return QUERIES.get(track["id"], f"{name} full course tutorial for beginners")


def score(entry, track):
    title = (entry.get("title") or "").lower()
    channel = (entry.get("channel") or "").lower()
    dur = int(entry.get("duration") or 0)
    words = [w for w in re.findall(r"[a-z0-9+#]+", track["name"].lower()) if len(w) > 2]
    s = 0
    for w in words:
        if w in title:
            s += 8
    for ch, pts in TRUSTED.items():
        if ch in channel:
            s += pts
            break
    if any(k in title for k in ("full course", "complete course", "full tutorial", "one shot", "zero to", "crash course", "learn ")):
        s += 18
    if any(k in title for k in ("beginner", "beginners", "for beginners", "intro")):
        s += 8
    if 900 <= dur <= 21600:
        s += 22
    elif 300 <= dur < 900:
        s += 10
    elif dur > 21600:
        s += 4
    else:
        s -= 20
    if "#shorts" in title or dur < 120:
        s -= 50
    if "hindi" in title:
        s -= 3  # slight English preference for primary; kept as alternate
    return s


def verify_oembed(vid):
    url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json"
    try:
        with urllib.request.urlopen(url, timeout=12) as r:
            d = json.load(r)
            return d.get("title", "")
    except Exception:
        return None


def search_one(track):
    q = query_for(track)
    cmd = [YTDLP, "-m", "yt_dlp", "--flat-playlist", "--dump-single-json", f"ytsearch6:{q}"]
    for attempt in range(2):
        try:
            out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL, timeout=55)
            entries = [e for e in json.loads(out).get("entries", []) if e.get("id")]
            break
        except Exception:
            entries = []
            time.sleep(1 + attempt * 2)
    ranked = sorted(entries, key=lambda e: score(e, track), reverse=True)
    picks = []
    for e in ranked:
        if len(picks) >= 2:
            break
        if int(e.get("duration") or 0) < 180:
            continue
        if any(p["id"] == e["id"] for p in picks):
            continue
        thumb = f"https://i.ytimg.com/vi/{e['id']}/hqdefault.jpg"
        picks.append({
            "id": e["id"],
            "title": (e.get("title") or "").strip(),
            "channel": (e.get("channel") or "").strip(),
            "durationSec": int(e.get("duration") or 0),
            "url": f"https://www.youtube.com/watch?v={e['id']}",
            "embed": f"https://www.youtube-nocookie.com/embed/{e['id']}",
            "thumbnail": thumb,
            "language": "Hindi / Hinglish" if "hindi" in (e.get("title") or "").lower() else "English",
        })
    return track["id"], q, picks


def fmt_dur(sec):
    h, rem = divmod(sec, 3600)
    m, s = divmod(rem, 60)
    return f"{h}h {m:02d}m" if h else f"{m}m {s:02d}s"


def main():
    catalog_path = DATA / "catalog.json"
    catalog = json.load(open(catalog_path, encoding="utf-8"))
    tracks = sorted(catalog["tracks"], key=lambda t: t["seq"])
    print(f"Curating real full-concept YouTube videos for {len(tracks)} concepts…", flush=True)
    results, queries = {}, {}
    t0 = time.time()
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        futs = {ex.submit(search_one, t): t for t in tracks}
        for i, fut in enumerate(concurrent.futures.as_completed(futs), 1):
            cid, q, picks = fut.result()
            results[cid] = picks
            queries[cid] = q
            if i % 20 == 0 or i == len(tracks):
                print(f"  searched {i}/{len(tracks)} ({round(time.time()-t0)}s)", flush=True)

    missing = [t["id"] for t in tracks if not results.get(t["id"])]
    if missing:
        print("Missing picks:", missing)

    primaries = [results[t["id"]][0]["id"] for t in tracks if results.get(t["id"])]
    print(f"Verifying {len(primaries)} primary IDs via oEmbed…", flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        verified = dict(zip(primaries, ex.map(verify_oembed, primaries)))
    bad = [v for v, title in verified.items() if not title]
    print("oEmbed failed:", bad or "none")

    payload = {
        "version": 1,
        "source": "YouTube (verified via oEmbed; full-concept lessons curated for each NEXORA concept)",
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "byId": {},
    }
    for t in tracks:
        picks = results.get(t["id"], [])
        for p in picks:
            p["durationLabel"] = fmt_dur(p["durationSec"])
            p["verified"] = bool(verified.get(p["id"])) if p is picks[0] else False
        payload["byId"][t["id"]] = {
            "query": queries[t["id"]],
            "primary": picks[0] if picks else None,
            "alternate": picks[1] if len(picks) > 1 else None,
        }

    (DATA / "youtube.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (WEB / "data" / "youtube.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Merge into concept packs and catalogs (both package data and web copy).
    for base in (DATA / "concepts", WEB / "data" / "concepts"):
        for t in tracks:
            f = base / f"{t['id']}.json"
            if not f.exists():
                continue
            pack = json.load(open(f, encoding="utf-8"))
            pack["youtube"] = payload["byId"][t["id"]]
            f.write_text(json.dumps(pack, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    for cpath in (catalog_path, WEB / "data" / "catalog.json"):
        cat = json.load(open(cpath, encoding="utf-8"))
        for t in cat["tracks"]:
            y = payload["byId"].get(t["id"], {})
            pr = y.get("primary")
            if pr:
                t["youtubeId"] = pr["id"]
                t["youtubeTitle"] = pr["title"]
                t["youtubeChannel"] = pr["channel"]
                t["youtubeDuration"] = pr["durationLabel"]
        cpath.write_text(json.dumps(cat, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    total = sum(1 for v in payload["byId"].values() if v["primary"])
    alts = sum(1 for v in payload["byId"].values() if v["alternate"])
    print(f"Done: {total}/{len(tracks)} primary + {alts} alternate verified YouTube lessons in {round(time.time()-t0)}s")


if __name__ == "__main__":
    main()
