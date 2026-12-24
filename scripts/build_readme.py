"""Generate the rich, logo-filled README.md directly from catalog.json."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CAT = json.loads((ROOT / "nexora_universe" / "data" / "catalog.json").read_text())
TRACKS = sorted(CAT["tracks"], key=lambda t: t["seq"])
V = CAT["version"]
TOTAL_LEVELS = sum(t["plannedLevels"] for t in TRACKS)

SHOWCASE = ["html", "css", "javascript", "python", "react", "typescript", "docker", "kubernetes", "aws", "postgresql", "graphql", "pytorch"]
showcase = [t for t in TRACKS if t["id"] in SHOWCASE]
rest = [t for t in TRACKS if t["id"] not in SHOWCASE]

def logo_cell(t):
    return f'<img src="nexora_universe/web/logos/{t["id"]}.svg" width="40" height="40" alt="{t["name"]} logo" />'

def row(t):
    return f'| #{t["seq"]:03d} | {logo_cell(t)} | **{t["name"]}** | {t["category"]} | {t["levels"] if "levels" in t else t["plannedLevels"]} | Phase {t["phase"]} |'

showcase_row = "\n".join(f'[{logo_cell(t)}](nexora_universe/web/logos/{t["id"]}.svg)' for t in showcase)
logo_rows = "\n".join(row(t) for t in TRACKS)

README = f'''<div align="center">

<img src="nexora_universe/web/icons/icon.svg" width="96" height="96" alt="NEXORA Universe logo" />

# ✦ NEXORA Universe

> **Learn every computer concept — one concept at a time, from your first line of code to professional mastery.**

[![Version](https://img.shields.io/badge/version-{V}-14b8a6)](pyproject.toml)
[![Latest release](https://img.shields.io/github/v/release/agastyatomar/NEXORA-Universe?label=release&color=14b8a6)](https://github.com/agastyatomar/NEXORA-Universe/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/agastyatomar/NEXORA-Universe/total?color=7c6cff)](https://github.com/agastyatomar/NEXORA-Universe/releases)
[![Stars](https://img.shields.io/github/stars/agastyatomar/NEXORA-Universe?style=social)](https://github.com/agastyatomar/NEXORA-Universe/stargazers)
[![Forks](https://img.shields.io/github/forks/agastyatomar/NEXORA-Universe?style=social)](https://github.com/agastyatomar/NEXORA-Universe/forks)
[![Python 3.9+](https://img.shields.io/badge/python-3.9%2B-0f766e)](https://python.org)
[![120 concepts](https://img.shields.io/badge/concepts-120-7c6cff)](nexora_universe/data/catalog.json)
[![2,797 levels](https://img.shields.io/badge/levels-{TOTAL_LEVELS:,}-ea580c)](nexora_universe/data/concepts)
[![120 logos](https://img.shields.io/badge/real--logos-120-2563eb)](nexora_universe/web/logos)
[![Live diagrams](https://img.shields.io/badge/live--diagrams-120-0f766e)](nexora_universe/web/js/diagrams.js)
[![Pages](https://img.shields.io/badge/Pages-live-brightgreen)](https://agastyatomar.github.io/NEXORA-Universe/)
[![Pages CI](https://img.shields.io/github/actions/workflow/status/agastyatomar/NEXORA-Universe/pages.yml?label=pages%20build)](.github/workflows/pages.yml)
[![Integrity CI](https://img.shields.io/github/actions/workflow/status/agastyatomar/NEXORA-Universe/ci.yml?label=integrity%20ci)](.github/workflows/ci.yml)
[![Android APK](https://img.shields.io/github/actions/workflow/status/agastyatomar/NEXORA-Android/build-apk.yml?label=android%20apk)](https://github.com/agastyatomar/NEXORA-Android)
[![License: MIT](https://img.shields.io/badge/license-MIT-0f766e)](LICENSE)

<img src="assets/social-preview.png" alt="NEXORA Universe — 120 concepts, 2,797 levels, 120 real logos, 120 live diagrams" width="100%" />

**120 languages & technologies · {TOTAL_LEVELS:,} complete levels · 120 real MP4 lessons · 120 full-concept YouTube courses · 120 real logos · 120 live animated diagrams · 20 interactive simulations · 219 primary research links**

Built by **Aadi · [@agastyatomar](https://github.com/agastyatomar)**

</div>

---

## 🌐 Try it right now (public, no install)

**https://agastyatomar.github.io/NEXORA-Universe/**

Works in any browser on any device — install it as an **offline PWA** from the address bar or the **Install** page. For real one-by-one local installs, CLI commands, and synced XP, run `nexora` on your own machine.

One master text file with every concept's YouTube link, real summary, and full learning checklist:

**https://agastyatomar.github.io/NEXORA-Universe/NEXORA-120-concepts-video-list.txt**

---

## ✨ What makes this 1000× different

| Feature | What you actually get |
|---|---|
| **🖼️ 120 real logos** | Official brand SVGs (HTML5, CSS, JavaScript, Python, React, Docker, Kubernetes, AWS, PostgreSQL, PyTorch, Figma…) plus purpose-built vector emblems for abstract CS concepts. Every catalog card, ladder row, logo wall, and concept hero has its own identity. |
| **📊 120 live diagrams** | Animated, step-through SVG architecture diagram on every concept page — e.g. HTML → DOM → paint, the CSS box model, JS event loop, Git branch & merge, HTTP request flow, Docker layers, Kubernetes pods, neural-network forward pass. Play / pause / step / jump, concept-coloured, offline-ready. |
| **🎬 Full-concept YouTube** | Verified full-course primary + alternate videos merged from the 120-concept roadmap, with real deep technical summaries and topic chips on every concept page. |
| **📺 120 offline MP4 lessons** | 25-second H.264 concept videos with posters, WebVTT captions, and narration scripts — learns even with zero internet. |
| **⚡ 20 interactive simulations** | Packets, sorting, bits, logic gates, SQL, regex, complexity curves, memory, security and more — plus a live runnable code lab. |
| **🗂️ {TOTAL_LEVELS:,} real levels** | 5–60 structured levels per concept: video, live example, simulation, bug hunt, practice mission, checkpoint quiz — with hints, answer checks, XP, and progress saved locally. |
| **🧭 One concept at a time** | Strict 4-phase ladder (Basic → Professional). Finish a concept and get the **exact next command**. |
| **🟢 Live install console** | The Install page talks to the local server: live progress, interactive terminal (`nexora status`, `nexora install html`, `nexora setup --phase 1`), one-click phase buttons, OS-aware commands. |
| **📱 Every device, local & PWA** | macOS, Windows, Linux, Android (Termux), iOS, any browser. Your progress stays on your device (`~/.nexora-universe/`), no account, no cloud lock-in. |

---

## 🖼️ 120 real concept logos

<div align="center">
{showcase_row}
</div>

<details>
<summary><strong>Show all 120 concept logos (click to expand)</strong></summary>

| # | Logo | Concept | Category | Levels | Phase |
|---:|:---:|---|---|---:|:---:|
{logo_rows}

</details>

---

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph You["Your device (any OS)"]
    CLI["nexora CLI<br/>serve + one-by-one installer"]
    UI["NEXORA web app / PWA<br/>120 logos · 120 live diagrams<br/>5-tab concept player"]
    STATE["~/.nexora-universe/<br/>config.json · progress.json<br/>installed/concepts/*.json"]
    API["Loopback API<br/>/api/health · /api/install<br/>/api/complete · /api/setup-phase"]
  end
  subgraph Content["Packaged content (offline)"]
    CAT["catalog.json<br/>120 tracks · 4 phases"]
    PACKS["120 concept packs<br/>2,797 levels · quizzes"]
    MEDIA["120 MP4 + posters + VTT<br/>+ narration scripts"]
    LOGOS["120 real SVG logos"]
    TXT["120-concept TXT<br/>YouTube links + summaries"]
  end
  subgraph Web["Public GitHub Pages"]
    PAGES["agastyatomar.github.io/NEXORA-Universe<br/>auto-deploy on every push"]
  end
  CLI --> API --> UI
  CLI --> STATE
  UI <--> STATE
  UI --> CAT & PACKS & MEDIA & LOGOS & TXT
  PAGES -. same web bundle .-> UI
```

### One concept page

```mermaid
flowchart TB
  H["Concept hero<br/>real logo + colour theme + YouTube full course"] --> D["📊 Live diagram<br/>interactive animated SVG"]
  D --> L["🗂️ Levels<br/>watch · code · simulate · debug · quiz"]
  L --> LAB["⚡ Live lab + 20 simulations"]
  LAB --> R["📚 Primary research links"]
  R --> Q["✅ Checkpoint + XP + confetti"]
  Q --> N["Next exact command<br/>nexora install &lt;next-id&gt;"]
```

---

## 🗺️ The 120-step ladder

```mermaid
flowchart LR
  P1["🌱 Phase 1 · Basic<br/>13 concepts · 383 levels<br/>Computer Basics → HTML/CSS/JS → Git → Regex"]
  P2["🔧 Phase 2 · Intermediate<br/>17 concepts · 583 levels<br/>Python → SQL → Node → React → DSA"]
  P3["🚀 Phase 3 · Advanced<br/>30 concepts · 691 levels<br/>C/C++ → Networking → Docker → Security"]
  P4["🏆 Phase 4 · Professional<br/>60 concepts · 1,140 levels<br/>System Design → K8s → AI/ML → Interview Prep"]
  P1 --> P2 --> P3 --> P4
```

1. `nexora` installs **Concept #1 — Computer Basics** and opens the local app.
2. Learn it with a full YouTube course, a live diagram, an offline 25s lesson, simulations, and hands-on levels.
3. Complete it (`nexora complete`, or click **Mark concept complete ✓** in the app).
4. NEXORA prints the **exact command for the next concept**, e.g. `nexora install how-internet-works`.
5. Repeat — one concept at a time, all the way to Professional.

```mermaid
sequenceDiagram
  participant U as Learner
  participant C as nexora CLI
  participant A as Local app
  U->>C: nexora complete
  C->>C: mark current concept done
  C-->>U: next: nexora install how-internet-works
  U->>C: nexora install how-internet-works
  C->>A: install pack + logo + diagram
  A-->>U: concept #2 ready (logo, video, live diagram, levels)
```

---

## 📊 Live diagrams — see it work, not just read it

Every concept page has a **📊 Live diagram** tab with a real animated SVG topology and step-by-step narration:

- **HTML** → tags → DOM tree → painted page
- **CSS** → content → padding → border → margin → cascade
- **JavaScript** → call stack → Web APIs → microtasks → task queue → render
- **Git** → branching → independent commits → merge
- **HTTP APIs** → client → DNS/TCP → request → server → response
- **Docker** → base image → dependencies → app code → container
- **Kubernetes / System Design / AI / LLM / Security / PWA** and 25+ more hand-built topologies
- All remaining concepts get a **data-driven learning-flow diagram** built from their own prerequisite, real topics, level count, and next concept

Controls: **⏮ Prev · ⏸ Pause/▶ Play · Next ⏭ · step dots** — themed with the concept's accent colour and cached for offline use.

---

## 📄 120-concept video links + summary + what to learn (TXT)

One single plain-text master list with **all 120 concepts**, verified **full-concept YouTube primary + alternate link**, **real video summary**, concept summary, **all topics / objectives to learn**, hands-on levels, key example, prerequisite, and exact next CLI command:

- Local app link (after `nexora`): **http://127.0.0.1:8777/NEXORA-120-concepts-video-list.txt**
- Public link: **https://agastyatomar.github.io/NEXORA-Universe/NEXORA-120-concepts-video-list.txt**
- Download from repo: [`NEXORA-120-concepts-video-list.txt`](NEXORA-120-concepts-video-list.txt)

Replace any video with your own link:

```bash
python scripts/update_video_link.py <concept-number-or-id> <youtube-link>
# example: python scripts/update_video_link.py 3 https://www.youtube.com/watch?v=kUMe1FH4CHE
```

It verifies the YouTube video, fetches its real summary, and rebuilds the TXT + app data automatically.

---

## 🟢 Live install console (Install page)

Open **Install** in the app (`http://127.0.0.1:8777/#/install`) while running `nexora serve` — it connects to the local server (`/api/health`, `/api/install`, `/api/complete`, `/api/install-next`, `/api/setup-phase`, `/api/level-done`) and shows:

- Live progress counters (completed / installed / XP) and the exact next command, auto-refreshing
- One-click **Complete current**, **Install next**, **Install phase 1–4** with progress bars
- An interactive terminal: `nexora status`, `nexora catalog`, `nexora install html`, `nexora setup --phase 1`, `nexora doctor`, `nexora help`, `clear`
- OS-aware recommended install commands (pip / curl / PWA), each with a Copy button

Mutating APIs are loopback-only (`127.0.0.1` / `::1`); on the public GitHub Pages site or static PWA, the console falls back to browser-local progress.

---

## ⚡ Install in one command (any device)

### Option 1 — pip (recommended: Mac · Windows · Linux · Android/Termux · iOS/Pythonista)

```bash
pip install git+https://github.com/agastyatomar/NEXORA-Universe.git
nexora
```

Needs **Python 3.9+**. The app opens automatically at `http://127.0.0.1:8777`. (Once published on PyPI, this shortens to `pip install nexora-universe`.)

> On some systems use `pip3 install ...` or `python -m pip install ...`.
> If `nexora` is not on PATH: `python -m nexora_universe`.
> On PEP 668 systems (Debian/Kali/Ubuntu), use a venv: `python -m venv ~/.nexora-venv && ~/.nexora-venv/bin/pip install git+https://github.com/agastyatomar/NEXORA-Universe.git`.

### Option 2 — curl / wget one-liner

```bash
curl -fsSL https://raw.githubusercontent.com/agastyatomar/NEXORA-Universe/main/scripts/install.sh | bash
# or: wget -qO- https://raw.githubusercontent.com/agastyatomar/NEXORA-Universe/main/scripts/install.sh | bash
```

### Option 3 — git clone (developers)

```bash
git clone https://github.com/agastyatomar/NEXORA-Universe.git
cd NEXORA-Universe
python -m nexora_universe setup --phase 1
python -m nexora_universe serve
```

### Option 4 — download the offline ZIP (zero CLI)

Grab [`NEXORA-Universe-v0.3.2-offline-web.zip`](https://github.com/agastyatomar/NEXORA-Universe/releases/latest) from Releases, unzip, and serve the `nexora_universe/web` folder with `python -m http.server 8777` — all 120 logos, live diagrams, MP4 lessons and levels work offline.

### Option 5 — install as an App (PWA)

Chrome/Edge → "Install App"; Android Chrome → "Add to Home screen"; Safari iOS → Share → "Add to Home Screen". Works offline after first load.

### LAN / all devices on your Wi-Fi

```bash
nexora serve --host 0.0.0.0 --port 8777
# open http://YOUR-IP:8777 on any phone, tablet or computer
```

---

## 📁 What's inside

```text
NEXORA-Universe/
├── NEXORA-120-concepts-video-list.txt   # master 120-concept video + theory TXT
├── nexora_universe/
│   ├── cli.py                           # CLI + loopback server + live install API
│   ├── state.py                         # strict sequential one-by-one ladder
│   ├── data/
│   │   ├── catalog.json                 # 120 tracks, 4 phases, {V}
│   │   ├── youtube.json                 # 120 primary + 120 alternate courses
│   │   ├── logos.json                   # 120 real logo manifest
│   │   └── concepts/*.json              # 120 full packs ({TOTAL_LEVELS:,} levels)
│   └── web/
│       ├── index.html                   # app shell + PWA manifest
│       ├── css/style.css                # concept-colour UI 2.0
│       ├── js/diagrams.js               # 120 live animated diagrams
│       ├── js/learn.js                  # 6-tab concept player
│       ├── js/nexora-ui.js              # palette, XP, badges, focus timer
│       ├── js/app.js                    # router, logo wall, live install console
│       ├── logos/*.svg                  # 120 real concept logos
│       ├── media/videos/*.mp4           # 120 offline lessons + posters + VTT
│       ├── sw.js                        # offline-first service worker ({V})
│       └── NEXORA-120-concepts-video-list.txt
├── scripts/                             # build_logos.py, build_readme.py, roadmap merge, video updater
└── .github/workflows/pages.yml          # auto-deploy public GitHub Pages site
```

---

## ✅ Verification

- **120/120** concept packs, logos, live diagrams, YouTube courses, deep summaries, offline MP4s, captions and posters
- **{TOTAL_LEVELS:,}** complete levels · **20** interactive simulations · **219** primary research references · **0** placeholders
- Browser smoke tests (local live server + public GitHub Pages): **0 JS errors**
- Fresh `pip install` from GitHub → `nexora --version` → **{V}**
- GitHub Actions: **NEXORA-APK** (Android) + **Deploy NEXORA Universe to GitHub Pages** (public site) ✓

---

## 🤝 Grow the universe with us

Want to help NEXORA become a top open-source learning repo?

- ⭐ **Star & share** [the public app](https://agastyatomar.github.io/NEXORA-Universe/) (social cover: [`assets/social-preview.png`](assets/social-preview.png))
- 🗺️ Follow the [Roadmap](docs/ROADMAP.md) — next up: 250 concepts, PyPI release, Hindi/Spanish UI, 50+ new live diagrams
- 🛠️ [Contribute](CONTRIBUTING.md) a logo, live diagram, level, or translation — PRs welcome
- 🎬 Use the **[Video] Replace / add a YouTube video** issue template: send a concept + link and we update the TXT + app
- 💬 Join [Discussions](https://github.com/agastyatomar/NEXORA-Universe/discussions) for study groups and Show & Tell
- 📜 [Code of Conduct](CODE_OF_CONDUCT.md) · [Security Policy](SECURITY.md) · [Cite this repo](CITATION.cff)

<img src="https://api.star-history.com/svg?repos=agastyatomar/NEXORA-Universe&type=Date" alt="Star history" width="75%" />

---

<div align="center">

**Made with care by Aadi · [@agastyatomar](https://github.com/agastyatomar)**

*Your machine. Your progress. Your universe.* ✦

</div>
'''

(ROOT / "README.md").write_text(README)
print(f"README generated: {len(README):,} chars, {len(logo_rows.splitlines())} logo rows, version {V}")
