"""Integrity validator for NEXORA Universe — run locally or in CI.

Checks: 120 tracks / packs / logos / diagrams / videos, version consistency,
offline asset presence, subpath-safe UI paths, and master TXT sync.
"""
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "nexora_universe" / "data"
WEB = ROOT / "nexora_universe" / "web"
ERR = []


def check(cond, msg):
    if not cond:
        ERR.append(msg)


def main():
    cat = json.loads((DATA / "catalog.json").read_text())
    tracks = sorted(cat["tracks"], key=lambda t: t["seq"])
    check(len(tracks) == 120, f"catalog has {len(tracks)} tracks, expected 120")
    check(len({t["id"] for t in tracks}) == len(tracks), "duplicate concept IDs")
    check(sorted({t["phase"] for t in tracks}) == [1, 2, 3, 4], "phases != 1..4")
    ver = cat["version"]
    pyproj = (ROOT / "pyproject.toml").read_text()
    check(f'version = "{ver}"' in pyproj, "pyproject.toml version mismatch")
    check(f'__version__ = "{ver}"' in (ROOT / "nexora_universe" / "__init__.py").read_text(),
          "__init__.py version mismatch")
    webcat = json.loads((WEB / "data" / "catalog.json").read_text())
    check(webcat["version"] == ver, "web catalog version mismatch")
    sw = (WEB / "sw.js").read_text()
    check(ver in sw, "sw.js version mismatch")
    check("'./js/diagrams.js'," in sw, "sw.js missing diagrams.js in core cache")

    yt = json.loads((WEB / "data" / "youtube.json").read_text())
    entries = yt.get("byId", yt) if isinstance(yt, dict) else yt
    check(len(entries) == 120, f"youtube.json has {len(entries)} entries")

    logos = json.loads((WEB / "data" / "logos.json").read_text())
    check(len(logos) == 120, f"logos.json has {len(logos)} entries")

    total_levels = 0
    for t in tracks:
        cid = t["id"]
        p = DATA / "concepts" / f"{cid}.json"
        check(p.exists(), f"missing concept pack: {cid}")
        if not p.exists():
            continue
        pack = json.loads(p.read_text())
        check(len(pack.get("levels", [])) > 0, f"{cid}: no levels")
        check(bool(pack.get("quiz")), f"{cid}: no quiz")
        check(bool(pack.get("simulation")), f"{cid}: no simulation")
        total_levels += len(pack.get("levels", []))
        check(bool(t.get("logo")), f"{cid}: catalog missing logo field")
        logo = WEB / "logos" / f"{cid}.svg"
        check(logo.exists(), f"missing logo SVG: {cid}")
        if logo.exists():
            try:
                ET.fromstring(logo.read_text())
            except ET.ParseError as e:
                ERR.append(f"invalid SVG {cid}: {e}")
        check((WEB / "media" / "videos" / f"{cid}.mp4").exists(), f"missing MP4: {cid}")
        check((WEB / "media" / "captions" / f"{cid}.vtt").exists(), f"missing VTT: {cid}")
        check((WEB / "media" / "posters" / f"{cid}.png").exists(), f"missing poster: {cid}")
        check((WEB / "media" / "scripts" / f"{cid}.txt").exists(), f"missing narration script: {cid}")
        check(cid in entries and entries[cid].get("primary", {}).get("id"), f"missing YouTube course: {cid}")

    check(total_levels == 2797, f"levels = {total_levels}, expected 2797")

    txt = (ROOT / "NEXORA-120-concepts-video-list.txt").read_text()
    check(len(re.findall(r"^#\d{3}  ", txt, re.M)) == 120, "master TXT concept count != 120")
    check((WEB / "NEXORA-120-concepts-video-list.txt").read_text() == txt, "web TXT out of sync")

    readme = (ROOT / "README.md").read_text()
    check(len(re.findall(r"nexora_universe/web/logos/.*\.svg", readme)) >= 120,
          "README logo table out of sync (run scripts/build_readme.py)")
    check("https://agastyatomar.github.io/NEXORA-Universe/" in readme, "README missing Pages URL")

    # subpath-safe web assets: no root-absolute local src/href
    for p in list(WEB.glob("*.html")) + list((WEB / "js").glob("*.js")):
        s = p.read_text()
        for m in re.finditer(r"""(?:src|href)=["'](/[^/][^"']*)["']""", s):
            ERR.append(f"absolute path in {p.relative_to(ROOT)}: {m.group(1)}")

    if ERR:
        print(f"FAIL — {len(ERR)} issue(s):")
        for e in ERR[:30]:
            print("  •", e)
        raise SystemExit(1)
    print(f"PASS — {len(tracks)} concepts · {total_levels:,} levels · 120 logos · "
          f"120 SVGs · 120 MP4+VTT+posters · version {ver}")


if __name__ == "__main__":
    main()
