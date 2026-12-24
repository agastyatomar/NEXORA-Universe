"""Build 120 real concept logos (official Simple Icons brand SVGs + semantic Lucide icons + custom emblems).

Outputs:
  nexora_universe/web/logos/<concept-id>.svg
  nexora_universe/web/data/logos.json
Also injects `logo`, `logoBrand`, `logoType` into both catalog.json copies.
"""
import concurrent.futures
import html
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "nexora_universe" / "web"
LOGO_DIR = WEB / "logos"
DATA_DIR = ROOT / "nexora_universe" / "data"
SI_VER = "16.41.0"
LU_VER = "1.96.0"
SI_BASE = f"https://cdn.jsdelivr.net/npm/simple-icons@{SI_VER}/icons"
LU_BASE = f"https://cdn.jsdelivr.net/npm/lucide-static@{LU_VER}/icons"
SI_META = Path(__file__).resolve().parent / ".simple-icons-meta.json"

# Official brand marks from Simple Icons
BRAND = {
    "html": "html5", "css": "css", "javascript": "javascript", "typescript": "typescript",
    "python": "python", "git": "git", "github": "github", "linux": "linux",
    "json-yaml": "json", "nodejs": "nodedotjs", "express": "express", "react": "react",
    "tailwind": "tailwindcss", "mysql": "mysql", "sqlite": "sqlite", "c": "c",
    "cpp": "cplusplus", "php": "php", "ruby": "ruby", "rails": "rubyonrails",
    "kotlin": "kotlin", "swift": "swift", "scala": "scala", "r": "r", "dart": "dart",
    "spring-boot": "springboot", "django": "django", "flask": "flask", "angular": "angular",
    "svelte": "svelte", "bootstrap": "bootstrap", "jquery": "jquery", "android": "android",
    "ios": "apple", "flutter": "flutter", "go": "go", "rust": "rust", "lua": "lua",
    "haskell": "haskell", "elixir": "elixir", "perl": "perl", "bash": "gnubash",
    "docker": "docker", "cicd": "githubactions", "postgresql": "postgresql",
    "mongodb": "mongodb", "redis": "redis", "nextjs": "nextdotjs", "vue": "vuedotjs",
    "state-management": "redux", "pwa": "pwa", "kubernetes": "kubernetes",
    "nginx": "nginx", "firebase": "firebase", "numpy": "numpy", "pandas": "pandas",
    "machine-learning": "scikitlearn", "deep-learning": "pytorch", "data-science": "jupyter",
    "llm-basics": "huggingface", "api-design": "swagger", "game-dev": "unity",
    "webgl": "webgl", "xml": "xml", "graphql": "graphql", "monitoring": "grafana",
    "mobile-ui-ux": "figma", "sockets": "socketdotio", "devtools": "googlechrome",
    "shaders": "threedotjs", "open-source": "githubactions",
}

# Hand-crafted official-style emblems for major brands absent from Simple Icons
CUSTOM = {
    "java": """<g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M6 8h9v4.5a4.5 4.5 0 0 1-4.5 4.5h0A4.5 4.5 0 0 1 6 12.5V8z" fill="#E76F00"/>
      <path d="M15 9h1.8a2.2 2.2 0 0 1 0 4.4H15" stroke="#E76F00" stroke-width="1.7"/>
      <path d="M5 19h11" stroke="#5382A1" stroke-width="1.8"/>
      <path d="M8.5 6.2c-.6-1 .6-1.6 0-2.6M11.5 6.2c-.6-1 .6-1.6 0-2.6M14.2 6.2c-.6-1 .6-1.6 0-2.6" stroke="#E76F00" stroke-width="1.5"/>
    </g><text x="12" y="12.4" text-anchor="middle" font-family="Arial,sans-serif" font-size="4.6" font-weight="800" fill="#fff">JAVA</text>""",
    "csharp": """<rect x="2" y="2" width="20" height="20" rx="4" fill="#512BD4"/>
      <text x="12" y="15.8" text-anchor="middle" font-family="Arial,sans-serif" font-size="10.5" font-weight="800" fill="#fff">C#</text>""",
    "aws": """<text x="12" y="11.4" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="800" fill="#FF9900">aws</text>
      <path d="M4.5 15.2c4.6 3.2 10.4 3.2 15 0" fill="none" stroke="#FF9900" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M17.4 14.1l2.4 1.1-1.1 2.4" fill="none" stroke="#FF9900" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>""",
    "matlab": """<g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 17.5l4.5-5 4 2.5 4.5-7 5 4" stroke="#E16737" stroke-width="2"/>
      <path d="M3 20h18M3 17.5v2.5M7.5 12.5v7.5M11.5 15v5M16 8v12M21 12v8" stroke="#0076A8" stroke-width="1.1" opacity=".8"/>
    </g><text x="12" y="6" text-anchor="middle" font-family="Arial,sans-serif" font-size="4.6" font-weight="800" fill="#E16737">MATLAB</text>""",
}
CUSTOM_COLOR = {
    "java": "E76F00", "csharp": "512BD4", "aws": "FF9900", "matlab": "E16737",
}

# Semantic Lucide vector icons for abstract/general concepts
LUCIDE = {
    "computer-basics": "monitor", "how-internet-works": "globe", "binary": "binary",
    "boolean-logic": "circuit-board", "regex": "regex", "sql": "database",
    "db-design": "table-2", "http-apis": "webhook", "data-structures": "list-tree",
    "algorithms": "workflow", "big-o": "trending-up", "testing": "flask-conical",
    "debugging": "bug", "package-managers": "package", "computer-architecture": "cpu",
    "operating-systems": "app-window", "concurrency": "refresh-cw",
    "memory-management": "memory-stick", "networking": "network", "websockets": "plug-zap",
    "cybersecurity": "shield-check", "web-security": "shield-alert",
    "cryptography": "key-round", "auth": "fingerprint", "api-auth": "key-square",
    "accessibility": "accessibility", "web-performance": "gauge", "canvas-2d": "pen-tool",
    "web-animation": "sparkles", "clean-code": "code-2", "build-projects": "hammer",
    "compilers": "file-code-2", "programming-paradigms": "blocks", "grpc": "radio-tower",
    "cloud": "cloud", "ai-fundamentals": "brain-circuit", "design-patterns": "shapes",
    "system-design": "server", "discrete-math": "sigma", "assembly": "cpu",
    "interview-prep": "briefcase-business", "secure-coding": "lock-keyhole",
    "sql-analytics": "chart-no-axes-combined", "uml-diagrams": "waypoints",
    "react-native": "smartphone",
}


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "NEXORA-Universe/0.3.2"})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode("utf-8")


ET.register_namespace("", "http://www.w3.org/2000/svg")


def inner_svg(svg_text):
    """Extract clean inner SVG geometry (no XML namespace prefixes or titles)."""
    root = ET.fromstring(svg_text)
    parts = []
    for child in root:
        if child.tag.rsplit("}", 1)[-1] == "title":
            continue
        s = ET.tostring(child, encoding="unicode")
        s = s.replace(' xmlns="http://www.w3.org/2000/svg"', "")
        parts.append(s)
    return "\n".join(parts)


def build_icon(cid, name, color, meta):
    if cid in CUSTOM:
        return inner_body(CUSTOM[cid]), "custom", CUSTOM_COLOR[cid]
    if cid in BRAND:
        slug = BRAND[cid]
        raw = fetch(f"{SI_BASE}/{slug}.svg")
        hexc = meta.get(slug, "111827")
        return inner_svg(raw), "brand", hexc
    if cid in LUCIDE:
        slug = LUCIDE[cid]
        raw = fetch(f"{LU_BASE}/{slug}.svg")
        return inner_svg(raw), "icon", color.lstrip("#")
    raise ValueError(f"no logo mapping for {cid}")


def inner_body(body):
    return body


def wrap_svg(cid, name, color, body, logo_type, hexc):
    """Compose a crisp 64x64 badge with consistent NEXORA framing."""
    accent = "#" + hexc if not hexc.startswith("#") else hexc
    if logo_type == "icon":
        glyph = (f'<g fill="none" stroke="{accent}" stroke-width="1.9" '
                 f'stroke-linecap="round" stroke-linejoin="round">{body}</g>')
    elif logo_type == "custom":
        glyph = body
    else:
        glyph = f'<g fill="{accent}">{body}</g>'
    safe_name = html.escape(name, quote=True)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="{safe_name} logo">
  <defs>
    <linearGradient id="bg-{cid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="{accent}" stop-opacity=".22"/>
      <stop offset="100%" stop-color="{accent}" stop-opacity=".06"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#bg-{cid})" stroke="{accent}" stroke-opacity=".38" stroke-width="1.5"/>
  <svg x="14" y="14" width="36" height="36" viewBox="0 0 24 24" overflow="visible">{glyph}</svg>
  <circle cx="53" cy="11" r="2.4" fill="{accent}" opacity=".85"/>
</svg>
'''


def main():
    catalog = json.loads((DATA_DIR / "catalog.json").read_text())
    tracks = catalog["tracks"]
    if not SI_META.exists():
        fetch_meta()
    meta = json.loads(SI_META.read_text())
    LOGO_DIR.mkdir(parents=True, exist_ok=True)

    def one(t):
        cid, name, color = t["id"], t["name"], t.get("color", "#0f766e")
        body, logo_type, hexc = build_icon(cid, name, color, meta)
        svg = wrap_svg(cid, name, color, body, logo_type, hexc)
        ET.fromstring(svg)  # validate XML
        (LOGO_DIR / f"{cid}.svg").write_text(svg)
        return cid, {"name": name, "type": logo_type, "brandColor": "#" + hexc,
                     "file": f"./logos/{cid}.svg"}

    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
        results = dict(ex.map(one, tracks))
    assert len(results) == 120, len(results)

    (WEB / "data" / "logos.json").write_text(json.dumps(results, indent=2))
    for t in tracks:
        info = results[t["id"]]
        t["logo"] = info["file"]
        t["logoType"] = info["type"]
        t["logoBrand"] = info["brandColor"]
    for path in (DATA_DIR / "catalog.json", WEB / "data" / "catalog.json"):
        path.write_text(json.dumps(catalog, indent=2))
    brands = sum(1 for v in results.values() if v["type"] in ("brand", "custom"))
    print(f"Built {len(results)} logos ({brands} official/custom brand marks, {120-brands} semantic icons)")


def fetch_meta():
    raw = fetch("https://cdn.jsdelivr.net/npm/simple-icons@latest/_data/simple-icons.json")
    items = json.loads(raw)
    def slug(title):
        s = title.lower().replace("+", "plus").replace(".", "dot").replace("&", "and")
        return re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    # real slugs use dotless forms for "Node.js", "Vue.js", "Next.js", "C++", "C#"
    overrides = {"Node.js": "nodedotjs", "Vue.js": "vuedotjs", "Next.js": "nextdotjs",
                 "C++": "cplusplus", "C#": "csharp", "Ruby on Rails": "rubyonrails",
                 "GNU Bash": "gnubash", "Socket.io": "socketdotio", "Three.js": "threedotjs",
                 "GitHub Actions": "githubactions", "Tailwind CSS": "tailwindcss",
                 "scikit-learn": "scikitlearn", "Google Cloud": "googlecloud"}
    meta = {overrides.get(i["title"], slug(i["title"])): i["hex"] for i in items}
    SI_META.write_text(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
