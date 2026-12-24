# ✦ NEXORA Universe

> **Learn every computer concept — one concept at a time, from your first line of code to professional mastery.**

[![Python 3.9+](https://img.shields.io/badge/python-3.9%2B-0f766e)](https://python.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-0f766e)](LICENSE)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux%20%7C%20Android%20%7C%20iOS%20%7C%20PWA-0f766e)](README.md)

**NEXORA Universe** is a local-first, offline-ready learning platform for **every computer concept**: 120 languages & technologies, **2,797 complete levels**, **120 real MP4 lesson videos** (with posters, captions, and narration scripts), live runnable examples, **20 interactive simulations** (packets, sorting, bits, logic gates, SQL, regex, complexity charts, memory, security), research links to primary docs, practice missions, and a hand-crafted UI that feels like a tool built by engineers, not a template.

It works **everywhere** — Mac, Windows, Linux, Android, iOS, and any modern browser as an installable **PWA**. It is built for **first-time learners** and **professional developers / IDE power users** alike.

Built by **Aadi · [@agastyatomar](https://github.com/agastyatomar)**.

**🌐 Public web app (no install needed):** **https://agastyatomar.github.io/NEXORA-Universe/** — open in any browser, install as a PWA, and learn all 120 concepts offline. (For real local one-by-one installs and XP sync, run `nexora` on your own device.)

---

## 📄 120-concept video links + summary + what to learn (TXT)

One single plain-text master list with **all 120 concepts**, a verified **full-concept YouTube primary + alternate video link** for each, the **real video summary**, concept summary, **all topics / objectives to learn**, hands-on levels, key example, prerequisite, and the exact next CLI command:

- Local app link (after `nexora`): **http://127.0.0.1:8777/NEXORA-120-concepts-video-list.txt**
- Download from repo: [`NEXORA-120-concepts-video-list.txt`](NEXORA-120-concepts-video-list.txt)

To replace any video with your own link, run:

```bash
python scripts/update_video_link.py <concept-number-or-id> <youtube-link>
# example: python scripts/update_video_link.py 3 https://www.youtube.com/watch?v=kUMe1FH4CHE
```

It verifies the YouTube video, fetches its real summary, and rebuilds the TXT + app data automatically.

---

## 🟢 Live install console (Install page)

Open **Install** inside the app (`http://127.0.0.1:8777/#/install`) when running via `nexora serve` — it connects to the local server (`/api/health`, `/api/install`, `/api/complete`, `/api/install-next`, `/api/setup-phase`, `/api/level-done`) and shows:

- Live progress counters (completed / installed / XP) and the exact next command, refreshing automatically
- One-click **Complete current**, **Install next**, and **Install phase 1–4** buttons
- An interactive terminal: type `nexora status`, `nexora catalog`, `nexora install html`, `nexora setup --phase 1`, `nexora doctor`, `nexora help` and run real local installs from the browser
- OS-aware recommended install commands (pip / curl / PWA), each with a Copy button

Mutating APIs are loopback-only (`127.0.0.1` / `::1`); opening the files statically or via PWA falls back to local browser progress.

---

## 🧭 The core idea: one concept at a time

No dumping 120 courses on you at once. NEXORA Universe installs and teaches **one concept at a time**:

1. `nexora` installs **Concept #1 — Computer Basics** and opens the local app.
2. You learn it with a short video lesson, live example, simulation, and practice checkpoint.
3. You complete it (`nexora complete`, or click **Mark concept complete ✓** in the app).
4. NEXORA immediately prints the **exact command to install the next concept**, e.g. `nexora install how-internet-works`.
5. Repeat — climbing a clear 120-step ladder grouped into **4 phases (Basic → Intermediate → Advanced → Professional)**.

Your progress lives locally in `~/.nexora-universe/` — your machine, your data, no account required.

```
$ nexora complete
✅ Concept completed ✅ — here is the command for the next one:
   Current concept: #2 How the Internet Works  (Phase 1 — Basic)
   Study it, then complete:  nexora complete how-internet-works
   Next concept to install:  nexora install how-internet-works   (#2 How the Internet Works)
   Progress: 1/120 completed · 1 installed
```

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

### Option 2 — curl / wget one-liner (Mac · Linux · Termux)

```bash
curl -fsSL https://raw.githubusercontent.com/agastyatomar/NEXORA-Universe/main/scripts/install.sh | bash
```

```bash
wget -qO- https://raw.githubusercontent.com/agastyatomar/NEXORA-Universe/main/scripts/install.sh | bash
```

Install a specific concept right away:

```bash
curl -fsSL https://raw.githubusercontent.com/agastyatomar/NEXORA-Universe/main/scripts/install.sh | bash -s -- html
```

### Option 3 — git clone (developers / contributors)

```bash
git clone https://github.com/agastyatomar/NEXORA-Universe.git
cd NEXORA-Universe
python -m nexora_universe          # installs concept #1 + starts local server
```

No third-party dependencies. You can also serve the web folder directly:

```bash
python -m http.server 8777 -d nexora_universe/web
```

### Option 4 — Install as an App (PWA) on every device

Start the server once (`nexora`), then:

| Device | How |
|---|---|
| **Chrome / Edge (Mac, Windows, Linux)** | Click the **Install** icon in the address bar, or the **Install App** button in NEXORA |
| **Android (Chrome)** | Menu ⋮ → **Install app** / **Add to Home screen** |
| **iPhone / iPad (Safari)** | Share ⤴ → **Add to Home Screen** |
| **Mac (Safari / Chrome)** | Share → **Add to Dock**, or Chrome Install |
| **Any device on your Wi-Fi** | Run `nexora serve --host 0.0.0.0`, then open `http://YOUR-IP:8777` on that device |

The service worker caches the app shell so it is **offline-ready**. All learning data stays on your device.

---

## 📟 Commands (complete reference)

| Command | What it does |
|---|---|
| `nexora` / `nexora serve` | Start the local app (installs concept #1 if fresh) |
| `nexora serve --port 8777 --host 0.0.0.0` | Serve on LAN for phones/tablets/other computers |
| `nexora status` | Full 120-concept ladder with `installed / completed / next` marks |
| `nexora install` | Install the next concept in your ladder |
| `nexora install html` / `nexora install 3` / `nexora install "Python"` | Install one specific concept (id, number, or name) |
| `nexora complete` | Mark the current concept complete → prints the next install command |
| `nexora complete html` | Mark a specific concept complete |
| `nexora next` | Complete current + install next in one step |
| `nexora catalog` | List all 120 concepts with their exact install commands |
| `nexora phases` | Show the 4 phases and your progress in each |
| `nexora setup --phase 1` | Optional bulk install of a phase (`1`, `2`, `3`, `4`, or `all`) |
| `nexora --version` | Show version |

Local HTTP API (only when serving on `127.0.0.1`): `GET /data/state.json`, `GET /api/concept/<id>`, `POST /api/complete`, `POST /api/install`, `POST /api/install-next`, `POST /api/level-done` — so buttons in the UI perform real installs and level progress on disk.

---

## ✨ What you get

### Every one of the 120 concepts ships complete — nothing is a placeholder

Open any concept (`#/learn/<id>`) and you get five full tabs:

| Tab | What's inside |
|---|---|
| **🎬 Video lesson** | A real 25-second H.264 MP4 (5 chapters: concept, why it matters, roadmap, key example, next step), poster image, WebVTT captions, downloadable MP4, optional voice narration, clickable chapter timeline, and full written narration script. |
| **🗂️ Levels** | Every planned level (6–90 per concept, **2,797 total**) with a topic, format (video / simulation / live example / real world / bug hunt / practice / quiz), objective, explanation, runnable example, hands-on task, graded quick check, hint, solution, XP, and common mistake. Progress and XP save on disk. |
| **⚡ Live lab** | An interactive simulation matched to the concept: Browser → DNS → Server request flow, Bubble Sort bars, bit toggler, logic-gate truth table, live SQL runner, regex tester, Big-O growth chart, HTML/CSS/JS sandbox, memory/security/Git/terminal/mobile step flows, and more. |
| **📚 Research** | Curated links to canonical primary docs, RFCs, standards, and free courses (219 links across the catalog), plus an engineer's research method and a complete topic dossier. |
| **✅ Checkpoint** | Concept quiz, one-click **Mark concept complete ✓**, and the exact next install command. |

- **Live code playground** — real editable JavaScript / HTML with instant output (edit, break, fix).
- **Learning paths** — Absolute Beginner, Web Developer, CS Foundations, Backend/APIs, Pro/Interview.
- **120 concepts in 4 phases** — Basic → Intermediate → Advanced → Professional.
- **Hand-crafted UI** — calm, readable, light/dark themes, responsive from phone to desktop, no generic AI template look.
- **Local-first & offline-ready PWA** — works on your machine; lesson videos and packs cache on first view for offline study. No account, no lock-in.
- **Beginner + Pro friendly** — plain-English first steps, plus deep systems/architecture content and a live playground for experienced devs.

### Phase overview

| Phase | Level | Concepts | Planned levels | Focus |
|---|---|---:|---:|---|
| **1** | Basic (Beginner) | 13 | 383 | Computer basics, how the internet works, HTML/CSS/JS, Git, Linux, binary |
| **2** | Intermediate | 17 | 583 | Python, TypeScript, SQL/DB, Node/React, APIs, DSA, testing |
| **3** | Advanced | 30 | 691 | C/C++/Java, OS, networking, security, Docker/CI, databases, real projects |
| **4** | Professional | 60 | 1,140 | System design, cloud/K8s, AI/ML, mobile, all major languages, interview & OSS |
| | **Total** | **120** | **2,797** | |

---

## 🪜 The 120-concept ladder (one-by-one)

Each row is installed with the command shown — in order, after completing the previous one.

### Phase 1 — Beginner

Start from zero: computer basics, web foundations (HTML/CSS/JS), Git, Linux, and core thinking.

| # | Concept | Category | Planned levels | Install command |
|---:|---|---|---:|---|
| 1 | Computer Basics for Beginners | Career | 15 | `nexora install computer-basics` |
| 2 | How the Internet Works | Career | 10 | `nexora install how-internet-works` |
| 3 | HTML | Web Foundations | 60 | `nexora install html` |
| 4 | CSS | Web Foundations | 70 | `nexora install css` |
| 5 | JavaScript | Web Foundations | 90 | `nexora install javascript` |
| 6 | VS Code / Dev Tools | Tools | 10 | `nexora install devtools` |
| 7 | Git | DevOps | 30 | `nexora install git` |
| 8 | GitHub | DevOps | 15 | `nexora install github` |
| 9 | Linux / Shell | DevOps | 35 | `nexora install linux` |
| 10 | Binary & Number Systems | Math for Coders | 15 | `nexora install binary` |
| 11 | Boolean Logic | Math for Coders | 10 | `nexora install boolean-logic` |
| 12 | JSON & YAML | Data/Formats | 8 | `nexora install json-yaml` |
| 13 | Regex | Data/Formats | 15 | `nexora install regex` |

### Phase 2 — Intermediate

Build real skills: Python, TypeScript, SQL/DB, Node/React, APIs, data structures & algorithms.

| # | Concept | Category | Planned levels | Install command |
|---:|---|---|---:|---|
| 14 | Python | Backend | 70 | `nexora install python` |
| 15 | TypeScript | Web Foundations | 40 | `nexora install typescript` |
| 16 | SQL | Database | 50 | `nexora install sql` |
| 17 | Database Design | Database | 20 | `nexora install db-design` |
| 18 | MySQL | Database | 20 | `nexora install mysql` |
| 19 | SQLite | Database | 15 | `nexora install sqlite` |
| 20 | Node.js | Backend | 40 | `nexora install nodejs` |
| 21 | Express.js | Backend | 30 | `nexora install express` |
| 22 | HTTP & APIs | Networking | 30 | `nexora install http-apis` |
| 23 | React | Frontend | 60 | `nexora install react` |
| 24 | Tailwind CSS | Frontend | 20 | `nexora install tailwind` |
| 25 | Data Structures | CS Fundamentals | 60 | `nexora install data-structures` |
| 26 | Algorithms | CS Fundamentals | 70 | `nexora install algorithms` |
| 27 | Big-O / Complexity | CS Fundamentals | 15 | `nexora install big-o` |
| 28 | Testing | Software Engineering | 20 | `nexora install testing` |
| 29 | Debugging & Problem Solving | Software Engineering | 15 | `nexora install debugging` |
| 30 | Package Managers (npm/pip) | Tools | 8 | `nexora install package-managers` |

### Phase 3 — Advanced

Go deeper: systems, networking, security, Docker/CI, C/C++/Java, databases, real projects.

| # | Concept | Category | Planned levels | Install command |
|---:|---|---|---:|---|
| 31 | C | Backend | 50 | `nexora install c` |
| 32 | C++ | Backend | 60 | `nexora install cpp` |
| 33 | Java | Backend | 60 | `nexora install java` |
| 34 | Computer Architecture | CS Fundamentals | 25 | `nexora install computer-architecture` |
| 35 | Operating Systems | CS Fundamentals | 35 | `nexora install operating-systems` |
| 36 | Concurrency & Parallelism | CS Fundamentals | 15 | `nexora install concurrency` |
| 37 | Memory Management | CS Fundamentals | 12 | `nexora install memory-management` |
| 38 | Networking Fundamentals | Networking | 35 | `nexora install networking` |
| 39 | WebSockets | Networking | 10 | `nexora install websockets` |
| 40 | Bash Scripting | DevOps | 20 | `nexora install bash` |
| 41 | Docker | DevOps | 25 | `nexora install docker` |
| 42 | CI/CD | DevOps | 15 | `nexora install cicd` |
| 43 | Cybersecurity Basics | Security | 20 | `nexora install cybersecurity` |
| 44 | Web Security | Security | 25 | `nexora install web-security` |
| 45 | Cryptography Basics | Security | 15 | `nexora install cryptography` |
| 46 | Auth & Identity | Security | 15 | `nexora install auth` |
| 47 | API Authentication | Backend | 10 | `nexora install api-auth` |
| 48 | PostgreSQL | Database | 20 | `nexora install postgresql` |
| 49 | MongoDB | Database | 25 | `nexora install mongodb` |
| 50 | Redis | Database | 15 | `nexora install redis` |
| 51 | Web Accessibility (A11y) | Web Foundations | 20 | `nexora install accessibility` |
| 52 | SEO & Web Performance | Web Foundations | 20 | `nexora install web-performance` |
| 53 | Next.js | Frontend | 30 | `nexora install nextjs` |
| 54 | Vue.js | Frontend | 30 | `nexora install vue` |
| 55 | State Management | Web | 12 | `nexora install state-management` |
| 56 | PWA / Offline Apps | Web | 10 | `nexora install pwa` |
| 57 | Canvas 2D | Game/Graphics | 15 | `nexora install canvas-2d` |
| 58 | Web Animation | Web | 12 | `nexora install web-animation` |
| 59 | Clean Code & Refactoring | Software Engineering | 15 | `nexora install clean-code` |
| 60 | Build Real Projects | Career | 20 | `nexora install build-projects` |

### Phase 4 — Professional

Pro level: system design, cloud/k8s, AI/ML, mobile, advanced languages, interview & OSS mastery.

| # | Concept | Category | Planned levels | Install command |
|---:|---|---|---:|---|
| 61 | Go (Golang) | Backend | 35 | `nexora install go` |
| 62 | Rust | Backend | 45 | `nexora install rust` |
| 63 | C# | Backend | 40 | `nexora install csharp` |
| 64 | PHP | Backend | 35 | `nexora install php` |
| 65 | Ruby | Backend | 25 | `nexora install ruby` |
| 66 | Ruby on Rails | Backend | 20 | `nexora install rails` |
| 67 | Kotlin | Backend | 30 | `nexora install kotlin` |
| 68 | Swift | Backend | 30 | `nexora install swift` |
| 69 | Scala | Backend | 15 | `nexora install scala` |
| 70 | R | Backend | 20 | `nexora install r` |
| 71 | Dart | Backend | 20 | `nexora install dart` |
| 72 | Spring Boot | Backend | 25 | `nexora install spring-boot` |
| 73 | Django | Backend | 30 | `nexora install django` |
| 74 | Flask | Backend | 20 | `nexora install flask` |
| 75 | Angular | Frontend | 30 | `nexora install angular` |
| 76 | Svelte | Frontend | 20 | `nexora install svelte` |
| 77 | Bootstrap | Frontend | 15 | `nexora install bootstrap` |
| 78 | jQuery | Frontend | 10 | `nexora install jquery` |
| 79 | Android (Java/Kotlin) | Mobile | 35 | `nexora install android` |
| 80 | iOS (Swift) | Mobile | 25 | `nexora install ios` |
| 81 | Flutter | Mobile | 30 | `nexora install flutter` |
| 82 | React Native | Mobile | 25 | `nexora install react-native` |
| 83 | Compilers & Interpreters | CS Fundamentals | 15 | `nexora install compilers` |
| 84 | Programming Paradigms | CS Fundamentals | 20 | `nexora install programming-paradigms` |
| 85 | gRPC / Protobuf basics | Networking | 10 | `nexora install grpc` |
| 86 | Kubernetes basics | DevOps | 15 | `nexora install kubernetes` |
| 87 | Nginx / Web Servers | DevOps | 10 | `nexora install nginx` |
| 88 | Cloud Fundamentals | Cloud | 20 | `nexora install cloud` |
| 89 | AWS Basics | Cloud | 25 | `nexora install aws` |
| 90 | Firebase | Cloud | 15 | `nexora install firebase` |
| 91 | AI Fundamentals | AI / Data | 15 | `nexora install ai-fundamentals` |
| 92 | Machine Learning | AI / Data | 35 | `nexora install machine-learning` |
| 93 | Deep Learning | AI / Data | 20 | `nexora install deep-learning` |
| 94 | Data Science | AI / Data | 20 | `nexora install data-science` |
| 95 | NumPy | AI / Data | 15 | `nexora install numpy` |
| 96 | Pandas | AI / Data | 20 | `nexora install pandas` |
| 97 | Prompt Engineering / LLM Basics | AI / Data | 15 | `nexora install llm-basics` |
| 98 | Software Design Patterns | Software Engineering | 20 | `nexora install design-patterns` |
| 99 | System Design Basics | Software Engineering | 25 | `nexora install system-design` |
| 100 | API Design | Software Engineering | 10 | `nexora install api-design` |
| 101 | Discrete Math Basics | Math for Coders | 15 | `nexora install discrete-math` |
| 102 | Game Dev Basics | Game/Graphics | 20 | `nexora install game-dev` |
| 103 | WebGL/Three.js Basics | Game/Graphics | 15 | `nexora install webgl` |
| 104 | Shaders Basics | Game/Graphics | 8 | `nexora install shaders` |
| 105 | Assembly Basics | Other Languages | 10 | `nexora install assembly` |
| 106 | Lua | Other Languages | 10 | `nexora install lua` |
| 107 | Haskell Basics | Other Languages | 10 | `nexora install haskell` |
| 108 | Elixir Basics | Other Languages | 10 | `nexora install elixir` |
| 109 | Perl Basics | Other Languages | 8 | `nexora install perl` |
| 110 | MATLAB/Octave Basics | Other Languages | 10 | `nexora install matlab` |
| 111 | Interview Prep (Coding) | Career | 30 | `nexora install interview-prep` |
| 112 | Open Source & Collaboration | Career | 10 | `nexora install open-source` |
| 113 | XML | Data/Formats | 6 | `nexora install xml` |
| 114 | GraphQL | Web | 15 | `nexora install graphql` |
| 115 | Monitoring & Logging | DevOps | 8 | `nexora install monitoring` |
| 116 | Secure Coding Practices | Security | 10 | `nexora install secure-coding` |
| 117 | SQL for Data Analysis | AI / Data | 12 | `nexora install sql-analytics` |
| 118 | Mobile UI/UX Basics | Mobile | 8 | `nexora install mobile-ui-ux` |
| 119 | Networking in Code | CS Fundamentals | 12 | `nexora install sockets` |
| 120 | UML & Diagrams | Software Engineering | 8 | `nexora install uml-diagrams` |

---

## 🗂️ Project structure

```
NEXORA-Universe/
├── nexora_universe/
│   ├── __init__.py          # package version
│   ├── __main__.py          # python -m nexora_universe
│   ├── cli.py               # CLI + local HTTP server + safe local API
│   ├── state.py             # one-by-one install/completion + level XP state
│   ├── data/
│   │   ├── catalog.json     # 120 concepts, phases, order, commands
│   │   ├── phases/phase{1..4}.json
│   │   └── concepts/        # 120 full concept packs (levels, video, research)
│   └── web/                 # PWA (no framework, no build step)
│       ├── index.html
│       ├── manifest.webmanifest
│       ├── sw.js            # offline service worker + media cache
│       ├── icons/icon.svg
│       ├── css/style.css
│       ├── js/app.js        # router, ladder, catalog, playground, simulation
│       ├── js/learn.js      # concept player: video, levels, live lab, research, quiz
│       ├── data/catalog.json
│       ├── data/concepts/   # 120 concept packs for the browser
│       └── media/
│           ├── videos/      # 120 H.264 MP4 lessons (25s, 5 chapters)
│           ├── posters/     # 120 PNG posters
│           ├── captions/    # 120 WebVTT caption files
│           └── scripts/     # 120 narration scripts
├── scripts/build_content.py # deterministic content + video generator
├── scripts/concept_facts.py # curated per-concept facts & examples
├── scripts/install.sh       # curl/wget one-liner installer
├── pyproject.toml           # pip install nexora-universe
├── MANIFEST.in
├── LICENSE                  # MIT
└── README.md
```

**State on your machine:** `~/.nexora-universe/config.json` (installed/completed lists) and `~/.nexora-universe/installed/concepts/<id>.json` (one JSON file per installed concept). Override the location with `NEXORA_HOME=/path`.

---

## 🛠️ Troubleshooting

- **`nexora: command not found`** → use `python -m nexora_universe`, or ensure Python's Scripts/bin directory is on PATH (`python -m pip install --user nexora-universe` on Linux/Mac).
- **Port 8777 in use** → `nexora serve --port 8780` (auto-fallback also picks a free port).
- **Open from another device** → `nexora serve --host 0.0.0.0`, then visit `http://YOUR-IP:8777`. Mutating API buttons are disabled on LAN for safety; use CLI commands on the host device.
- **PWA install button missing** → use your browser's menu (see PWA table above); some browsers require `localhost` or HTTPS for the install prompt.
- **Reset your ladder** → delete `~/.nexora-universe/` and run `nexora` again.

---

## 🚧 Roadmap

This release ships **everything for all 120 concepts**: the one-by-one ladder, 2,797 complete levels, 120 MP4 lesson videos with captions/voice/poster/scripts, 20 interactive simulation types, 219 research links, learning paths, live playground, PWA offline caching, and the local CLI installer for every device. Install concepts in order (1 → 120) so you learn one at a time; the full library is already included locally. Future releases will expand per-concept lesson depth, additional languages, and translated audio/captions.

---

## 👤 Developer

**Aadi** · [GitHub @agastyatomar](https://github.com/agastyatomar) · [NEXORA-Universe](https://github.com/agastyatomar/NEXORA-Universe)

MIT License — free to use, learn, and build on.
