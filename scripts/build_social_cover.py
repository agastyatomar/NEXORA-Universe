"""Generate a 1280x640 social/OG cover using real NEXORA concept logos."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "nexora_universe" / "web"
OUT = ROOT / "assets"
OUT.mkdir(exist_ok=True)
CAT = json.loads((ROOT / "nexora_universe" / "data" / "catalog.json").read_text())
LEVELS = sum(t["plannedLevels"] for t in CAT["tracks"])
V = CAT["version"]

SHOW = ["html", "css", "javascript", "typescript", "python", "react",
        "docker", "kubernetes", "postgresql", "graphql", "deep-learning", "aws"]


def embed_logo(cid, x, y, size=68):
    svg = (WEB / "logos" / f"{cid}.svg").read_text()
    # strip outer <svg ...> and </svg>, keep inner defs/rect/g
    inner = re.sub(r"^<svg[^>]*>", "", svg.strip(), count=1)
    inner = inner.rsplit("</svg>", 1)[0]
    # make gradient id unique per badge
    inner = inner.replace(f'id="bg-{cid}"', f'id="cv-{cid}"').replace(f'url(#bg-{cid})', f'url(#cv-{cid})')
    return f'<g transform="translate({x},{y})">{inner}</g>'


badges = "\n  ".join(embed_logo(cid, 62 + i * 98, 472, 68) for i, cid in enumerate(SHOW))

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#070d1c"/><stop offset="55%" stop-color="#0c1a2a"/><stop offset="100%" stop-color="#0b2e2f"/>
    </linearGradient>
    <radialGradient id="glow1"><stop offset="0%" stop-color="#7c6cff" stop-opacity=".38"/><stop offset="100%" stop-color="#7c6cff" stop-opacity="0"/></radialGradient>
    <radialGradient id="glow2"><stop offset="0%" stop-color="#2dd4bf" stop-opacity=".28"/><stop offset="100%" stop-color="#2dd4bf" stop-opacity="0"/></radialGradient>
    <linearGradient id="ttl" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#f7f8ff"/><stop offset="65%" stop-color="#a7f3d0"/><stop offset="100%" stop-color="#c4b5fd"/></linearGradient>
    <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M36 0H0V36" fill="none" stroke="#ffffff" stroke-opacity=".04" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1280" height="640" fill="url(#bg)"/>
  <rect width="1280" height="640" fill="url(#grid)"/>
  <circle cx="220" cy="120" r="420" fill="url(#glow1)"/>
  <circle cx="1120" cy="520" r="380" fill="url(#glow2)"/>

  <g transform="translate(62,58) scale(.82)">
    <rect width="128" height="128" rx="28" fill="#0f766e"/>
    <g transform="translate(64 62)">
      <polygon points="0,-30 8,-10 30,-10 12,4 18,26 0,12 -18,26 -12,4 -30,-10 -8,-10" fill="#a7f3d0"/>
      <circle cx="0" cy="2" r="8" fill="#f7f8f6"/><circle cx="0" cy="2" r="3.5" fill="#0f766e"/>
    </g>
    <text x="64" y="108" font-family="Arial,Helvetica,sans-serif" font-size="16" font-weight="700" fill="#d7f5ef" text-anchor="middle" letter-spacing="4">NEXORA</text>
  </g>
  <text x="180" y="108" font-family="Arial,Helvetica,sans-serif" font-size="18" font-weight="700" fill="#2dd4bf" letter-spacing="5">NEXORA UNIVERSE  ·  v{V}</text>
  <text x="62" y="222" font-family="Arial,Helvetica,sans-serif" font-size="78" font-weight="800" fill="url(#ttl)">Learn every computer concept.</text>
  <text x="62" y="298" font-family="Arial,Helvetica,sans-serif" font-size="40" font-weight="600" fill="#cbd5e1">One concept at a time — from first line to pro.</text>

  <g font-family="Arial,Helvetica,sans-serif" font-size="20" font-weight="700">
    <rect x="62" y="340" width="206" height="52" rx="26" fill="#7c6cff" fill-opacity=".20" stroke="#7c6cff" stroke-opacity=".55"/>
    <text x="165" y="373" fill="#e9d5ff" text-anchor="middle">120 CONCEPTS</text>
    <rect x="284" y="340" width="212" height="52" rx="26" fill="#2dd4bf" fill-opacity=".16" stroke="#2dd4bf" stroke-opacity=".55"/>
    <text x="390" y="373" fill="#a7f3d0" text-anchor="middle">{LEVELS:,} LEVELS</text>
    <rect x="512" y="340" width="228" height="52" rx="26" fill="#fbbf24" fill-opacity=".14" stroke="#fbbf24" stroke-opacity=".50"/>
    <text x="626" y="373" fill="#fde68a" text-anchor="middle">120 REAL LOGOS</text>
    <rect x="756" y="340" width="248" height="52" rx="26" fill="#38bdf8" fill-opacity=".14" stroke="#38bdf8" stroke-opacity=".50"/>
    <text x="880" y="373" fill="#bae6fd" text-anchor="middle">120 LIVE DIAGRAMS</text>
    <rect x="1020" y="340" width="198" height="52" rx="26" fill="#ffffff" fill-opacity=".07" stroke="#ffffff" stroke-opacity=".28"/>
    <text x="1119" y="373" fill="#e2e8f0" text-anchor="middle">OFFLINE PWA</text>
  </g>

  <text x="62" y="452" font-family="Arial,Helvetica,sans-serif" font-size="15" font-weight="700" fill="#94a3b8" letter-spacing="2">REAL LOGOS · LIVE DIAGRAMS · FULL YOUTUBE COURSES · SIMULATIONS</text>
  {badges}
  <text x="62" y="588" font-family="Arial,Helvetica,sans-serif" font-size="19" font-weight="600" fill="#cbd5e1">agastyatomar.github.io/NEXORA-Universe</text>
  <text x="1218" y="588" font-family="Arial,Helvetica,sans-serif" font-size="19" font-weight="600" fill="#2dd4bf" text-anchor="end">built by @agastyatomar</text>
</svg>
'''
(OUT / "social-preview.svg").write_text(svg)
print("SVG written:", len(svg), "bytes")
