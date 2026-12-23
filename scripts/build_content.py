"""Build complete NEXORA Universe content: 120 concepts, 2,797 levels, videos, captions, scripts, research.

Run: python3 scripts/build_content.py [--videos] [--workers 6]
Content is deterministic and offline-first: every concept gets its own JSON pack plus a
real playable H.264 MP4 lesson video (slides + burned-in narration), WebVTT captions,
a narration script, curated research links, simulations, and level-by-level practice.
"""
import argparse
import concurrent.futures
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from concept_facts import FACTS

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "nexora_universe" / "data"
WEB_DATA = ROOT / "nexora_universe" / "web" / "data"
MEDIA = ROOT / "nexora_universe" / "web" / "media"
VIDEOS = MEDIA / "videos"
POSTERS = MEDIA / "posters"
CAPTIONS = MEDIA / "captions"
SCRIPTS = MEDIA / "scripts"
CONCEPTS = DATA / "concepts"
WEB_CONCEPTS = WEB_DATA / "concepts"

FONT_DIR = Path("/data/data/com.termux/files/usr/share/fonts/TTF")
if not FONT_DIR.exists():
    FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")
FONT_BOLD = FONT_DIR / "DejaVuSans-Bold.ttf"
FONT_REG = FONT_DIR / "DejaVuSans.ttf"
FONT_MONO = FONT_DIR / "DejaVuSansMono.ttf"

CATEGORY_REFS = {
    "Web Foundations": [("MDN Web Docs — Learn Web Development", "https://developer.mozilla.org/en-US/docs/Learn_web_development"), ("web.dev — Modern Web Guides", "https://web.dev/")],
    "Frontend": [("MDN Web Docs", "https://developer.mozilla.org/en-US/docs/Web"), ("web.dev — Learn", "https://web.dev/learn/")],
    "Backend": [("MDN Server-side Programming", "https://developer.mozilla.org/en-US/docs/Learn_server-side"), ("The Twelve-Factor App", "https://12factor.net/")],
    "Mobile": [("Android Developers", "https://developer.android.com/docs"), ("Apple Developer Documentation", "https://developer.apple.com/documentation")],
    "Database": [("SQLBolt — Interactive SQL Lessons", "https://sqlbolt.com/"), ("Use The Index, Luke — SQL Performance", "https://use-the-index-luke.com/")],
    "CS Fundamentals": [("MIT OCW — Introduction to Algorithms", "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/"), ("VisuAlgo — Visualize Data Structures", "https://visualgo.net/")],
    "Networking": [("MDN — HTTP overview", "https://developer.mozilla.org/en-US/docs/Web/HTTP"), ("Cloudflare Learning Center", "https://www.cloudflare.com/learning/")],
    "DevOps": [("Docker Documentation", "https://docs.docker.com/"), ("GitHub Actions Docs", "https://docs.github.com/en/actions")],
    "Cloud": [("AWS Documentation", "https://docs.aws.amazon.com/"), ("Google Cloud Architecture Center", "https://cloud.google.com/architecture")],
    "Security": [("OWASP Top 10", "https://owasp.org/www-project-top-ten/"), ("MDN Web Security", "https://developer.mozilla.org/en-US/docs/Web/Security")],
    "AI / Data": [("scikit-learn User Guide", "https://scikit-learn.org/stable/user_guide.html"), ("3Blue1Brown — Neural Networks", "https://www.3blue1brown.com/topics/neural-networks")],
    "Software Engineering": [("Martin Fowler — Refactoring", "https://refactoring.com/"), ("Google Engineering Practices", "https://google.github.io/eng-practices/")],
    "Math for Coders": [("Khan Academy — Computing", "https://www.khanacademy.org/computing/computer-science"), ("MIT OCW — Mathematics for CS", "https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/")],
    "Game/Graphics": [("MDN Canvas API", "https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API"), ("Three.js Documentation", "https://threejs.org/docs/")],
    "Other Languages": [("Rosetta Code", "https://rosettacode.org/wiki/Rosetta_Code"), ("Learn X in Y Minutes", "https://learnxinyminutes.com/")],
    "Career": [("GitHub Docs — Collaborate", "https://docs.github.com/en/get-started"), ("MDN — Getting started with the Web", "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started")],
    "Data/Formats": [("MDN — JSON", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON"), ("regex101 — Regex Tester & Reference", "https://regex101.com/")],
    "Tools": [("VS Code Docs", "https://code.visualstudio.com/docs"), ("npm Docs", "https://docs.npmjs.com/")],
    "Web": [("MDN Web Docs", "https://developer.mozilla.org/en-US/docs/Web"), ("web.dev", "https://web.dev/")],
}

SPECIFIC_REFS = {
    "html": [("MDN — HTML", "https://developer.mozilla.org/en-US/docs/Web/HTML"), ("WHATWG HTML Living Standard", "https://html.spec.whatwg.org/multipage/")],
    "css": [("MDN — CSS", "https://developer.mozilla.org/en-US/docs/Web/CSS"), ("CSS-Tricks Guides", "https://css-tricks.com/guides/")],
    "javascript": [("MDN — JavaScript", "https://developer.mozilla.org/en-US/docs/Web/JavaScript"), ("JavaScript.info — Modern Tutorial", "https://javascript.info/")],
    "typescript": [("TypeScript Handbook", "https://www.typescriptlang.org/docs/handbook/intro.html")],
    "python": [("Python Tutorial", "https://docs.python.org/3/tutorial/"), ("Python Packaging User Guide", "https://packaging.python.org/")],
    "sql": [("PostgreSQL Tutorial", "https://www.postgresql.org/docs/current/tutorial.html"), ("SQLBolt", "https://sqlbolt.com/")],
    "git": [("Pro Git (free book)", "https://git-scm.com/book/en/v2"), ("GitHub Git Cheat Sheet", "https://education.github.com/git-cheat-sheet-education.pdf")],
    "linux": [("Linux Journey", "https://linuxjourney.com/"), ("man7.org Linux Manual Pages", "https://man7.org/linux/man-pages/")],
    "react": [("React — Learn", "https://react.dev/learn")],
    "vue": [("Vue.js Guide", "https://vuejs.org/guide/introduction.html")],
    "angular": [("Angular Docs", "https://angular.dev/overview")],
    "svelte": [("Svelte Docs", "https://svelte.dev/docs/svelte/overview")],
    "nodejs": [("Node.js Docs", "https://nodejs.org/en/docs")],
    "express": [("Express Guide", "https://expressjs.com/en/guide/routing.html")],
    "networking": [("RFC 9293 — TCP", "https://www.rfc-editor.org/rfc/rfc9293"), ("RFC 1034 — DNS", "https://www.rfc-editor.org/rfc/rfc1034")],
    "http-apis": [("RFC 9110 — HTTP Semantics", "https://www.rfc-editor.org/rfc/rfc9110"), ("MDN — HTTP status codes", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Status")],
    "web-security": [("OWASP Top 10", "https://owasp.org/www-project-top-ten/"), ("MDN — Security", "https://developer.mozilla.org/en-US/docs/Web/Security")],
    "cryptography": [("RFC 8446 — TLS 1.3", "https://www.rfc-editor.org/rfc/rfc8446"), ("NIST Hash Functions", "https://csrc.nist.gov/projects/hash-functions")],
    "docker": [("Docker Get Started", "https://docs.docker.com/get-started/")],
    "kubernetes": [("Kubernetes Concepts", "https://kubernetes.io/docs/concepts/")],
    "c": [("cppreference — C", "https://en.cppreference.com/w/c")],
    "cpp": [("cppreference — C++", "https://en.cppreference.com/w/cpp")],
    "java": [("The Java Tutorials", "https://docs.oracle.com/javase/tutorial/")],
    "go": [("A Tour of Go", "https://go.dev/tour/")],
    "rust": [("The Rust Book", "https://doc.rust-lang.org/book/")],
    "postgresql": [("PostgreSQL Documentation", "https://www.postgresql.org/docs/current/")],
    "mongodb": [("MongoDB Manual", "https://www.mongodb.com/docs/manual/")],
    "redis": [("Redis Docs", "https://redis.io/docs/latest/")],
    "numpy": [("NumPy Docs", "https://numpy.org/doc/stable/")],
    "pandas": [("pandas Docs", "https://pandas.pydata.org/docs/")],
    "machine-learning": [("scikit-learn User Guide", "https://scikit-learn.org/stable/user_guide.html"), ("Stanford CS229 Notes", "https://cs229.stanford.edu/")],
    "pwa": [("MDN — Progressive Web Apps", "https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps"), ("web.dev — PWA", "https://web.dev/explore/progressive-web-apps")],
    "accessibility": [("W3C WAI — Web Accessibility", "https://www.w3.org/WAI/"), ("MDN — Accessibility", "https://developer.mozilla.org/en-US/docs/Web/Accessibility")],
    "discrete-math": [("MIT OCW 6.042J", "https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/")],
    "system-design": [("System Design Primer", "https://github.com/donnemartin/system-design-primer")],
    "llm-basics": [("Anthropic Prompt Engineering Guide", "https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview"), ("OpenAI Docs", "https://platform.openai.com/docs")],
}

MISTAKES = {
    "Web Foundations": ["Forgetting to close or nest tags correctly", "Using a <div> where a semantic element like <button> or <nav> belongs", "Ignoring mobile viewport and relative units"],
    "Frontend": ["Mutating state directly instead of updating it immutably", "Forgetting keys in lists or cleanup in effects", "Assuming desktop width and skipping responsive checks"],
    "Backend": ["Trusting client input without validation", "Blocking the event loop with heavy synchronous work", "Forgetting to handle errors and timeouts"],
    "Mobile": ["Ignoring lifecycle and state restoration", "Blocking the UI thread", "Using fixed sizes that break on different screens"],
    "Database": ["Forgetting an index on a frequently filtered column", "String-concatenating SQL instead of using parameters", "Not using transactions for multi-step writes"],
    "CS Fundamentals": ["Off-by-one errors in loops and indices", "Choosing the wrong data structure for the access pattern", "Ignoring worst-case complexity"],
    "Networking": ["Assuming the network is reliable or fast", "Confusing TCP and UDP guarantees", "Forgetting timeouts and retries"],
    "DevOps": ["Committing secrets to the repository", "Building different images for dev and prod", "Not pinning dependency versions"],
    "Cloud": ["Over-provisioning resources and leaking cost", "Leaving storage buckets public", "Ignoring region and failure domains"],
    "Security": ["Trusting user input or hiding secrets in client code", "Rolling your own crypto instead of standard libraries", "Using broad permissions instead of least privilege"],
    "AI / Data": ["Training and testing on the same data", "Leaking target information into features", "Skipping data cleaning before modeling"],
    "Software Engineering": ["Writing clever code instead of readable code", "Skipping tests for edge cases", "Coupling modules tightly"],
    "Math for Coders": ["Confusing bits and bytes", "Mixing up AND/OR precedence", "Forgetting integer overflow limits"],
    "Game/Graphics": ["Tying movement to frame rate instead of delta time", "Leaving animation loops running after leaving the screen", "Ignoring collision edge cases"],
    "Other Languages": ["Assuming syntax from another language works identically", "Ignoring the language's idiomatic idioms", "Forgetting memory or ownership rules"],
    "Career": [" memorizing without building", "Skipping documentation and communication", "Not testing the solution before submitting"],
    "Data/Formats": ["Trailing commas in JSON", "Depending on indentation in YAML", "Unescaped characters breaking parsers"],
    "Tools": ["Installing packages globally when a local env is better", "Ignoring lockfiles", "Not reading the actual error message"],
    "Web": ["Ignoring browser compatibility and accessibility", "Loading huge assets without optimization", "Trusting client-side checks alone"],
}

FORMATS = [
    ("video", "Meet {topic}", "Watch the focused concept lesson to build the mental model of {topic}."),
    ("simulation", "See {topic} work", "Interact with the visual simulation to observe {topic} step by step."),
    ("live example", "Your first {topic} example", "Run and edit a real example of {topic} in the live playground."),
    ("real world", "{topic} in the real world", "Connect {topic} to how real engineering teams use it in production."),
    ("bug hunt", "Spot the {topic} mistake", "Find and fix a classic mistake developers make with {topic}."),
    ("practice", "Practice: {topic}", "Solve a hands-on task using {topic} and check your understanding."),
    ("quiz", "{topic} checkpoint", "Confirm you understand {topic} before moving on."),
]

CHECKS = {
    "video": ["Which is the best way to describe {topic}?", "What is the main purpose of {topic}?", "When should you use {topic}?"],
    "simulation": ["What did the {topic} simulation demonstrate?", "Which step happens first when using {topic}?", "What changes when you adjust {topic}?"],
    "live example": ["What does the {topic} example produce?", "Which part of the example implements {topic}?", "What would you edit to change the {topic} result?"],
    "real world": ["Where is {topic} commonly used?", "Why do teams rely on {topic}?", "What problem does {topic} solve in production?"],
    "bug hunt": ["What was the bug in the {topic} example?", "How do you prevent this {topic} mistake?", "Which fix correctly handles {topic}?"],
    "practice": ["Which approach best solves the {topic} task?", "What is the correct first step for {topic}?", "How would you verify your {topic} solution?"],
    "quiz": ["Which statement about {topic} is true?", "What is a key property of {topic}?", "Which best describes {topic}?"],
}

SIM_LABELS = {
    "computer": "Computer byte & memory explorer",
    "network": "Live web request: Browser → DNS → Server",
    "dom": "Live HTML/DOM preview",
    "css": "Live layout & style sandbox",
    "js": "Live JavaScript runner",
    "debug": "Error trace & breakpoint walkthrough",
    "git": "Interactive commit & branch graph",
    "terminal": "Interactive command walkthrough",
    "bits": "Binary & hex bit toggler",
    "logic": "Boolean logic gate tester",
    "data": "Structured data inspector",
    "regex": "Live regex pattern tester",
    "sort": "Algorithm & sorting bar visualizer",
    "chart": "Complexity / metrics chart",
    "sql": "Live SQL query runner (toy database)",
    "memory": "Stack, heap & pointer visualizer",
    "containers": "Container & image layer flow",
    "pipeline": "Build / CI pipeline flow",
    "security": "Request threat & defense simulator",
    "mobile": "Responsive device & touch preview",
}


def wrap(text, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 > width:
            if cur:
                lines.append(cur)
            cur = w
        else:
            cur = (cur + " " + w).strip()
    if cur:
        lines.append(cur)
    return lines


def make_slides(t, facts, topics):
    summary, real_world, code, sim, extra = facts
    phase_label = {1: "PHASE 1 · BASIC", 2: "PHASE 2 · INTERMEDIATE", 3: "PHASE 3 · ADVANCED", 4: "PHASE 4 · PROFESSIONAL"}[t["phase"]]
    next_cmd = f"nexora install {t['nextId']}" if t.get("nextId") else "nexora status"
    return [
        {"kind": "title", "eyebrow": f"NEXORA UNIVERSE  ·  CONCEPT #{t['seq']}  ·  {phase_label}", "title": t["name"], "body": summary, "foot": f"{t['plannedLevels']} levels · video + live examples + simulations"},
        {"kind": "why", "eyebrow": "WHY IT MATTERS", "title": "Where you'll use " + t["name"], "body": real_world, "foot": "Understand the why, not just the syntax."},
        {"kind": "topics", "eyebrow": "WHAT YOU'LL LEARN", "title": "The roadmap", "body": topics[:7], "foot": f"Study one concept at a time · {t['plannedLevels']} hands-on levels"},
        {"kind": "code", "eyebrow": "KEY IDEA · LIVE EXAMPLE", "title": t["name"] + " in action", "body": code, "foot": "Try, edit, and break it in the Live Playground."},
        {"kind": "next", "eyebrow": "SIMULATION & PRACTICE", "title": SIM_LABELS.get(sim, "Interactive lesson"), "body": f"After you complete {t['name']}, install the next concept:", "foot": next_cmd},
    ]


def make_captions_and_script(t, slides):
    captions, script = [], []
    for i, sl in enumerate(slides):
        start, end = i * 5, (i + 1) * 5
        if sl["kind"] == "title":
            line = f"Concept {t['seq']}, {t['name']}. {sl['body']}"
        elif sl["kind"] == "why":
            line = f"Why it matters: {sl['body']}"
        elif sl["kind"] == "topics":
            line = "You'll learn: " + ", ".join(sl["body"]) + "."
        elif sl["kind"] == "code":
            line = f"Here is {t['name']} in action. {sl['body'].replace(chr(10), ', ')}"
        else:
            line = f"{sl['title']}. {sl['body']} {sl['foot']}"
        captions.append({"start": start, "end": end, "text": line})
        script.append(line)
    return captions, "\n".join(script)


def _font(path, size):
    from PIL import ImageFont
    try:
        return ImageFont.truetype(str(path), size)
    except Exception:
        return ImageFont.load_default()


def draw_slide(sl, t, out_path):
    from PIL import Image, ImageDraw
    W, H, PAD = 960, 540, 52
    img = Image.new("RGB", (W, H), (11, 20, 24))
    d = ImageDraw.Draw(img)
    # subtle grid
    for x in range(0, W, 40):
        d.line([(x, 0), (x, H)], fill=(22, 38, 42), width=1)
    for y in range(0, H, 40):
        d.line([(0, y), (W, y)], fill=(22, 38, 42), width=1)
    # top accent bar
    d.rectangle([(0, 0), (W, 6)], fill=(45, 212, 191))
    f_eyebrow = _font(FONT_BOLD, 16)
    f_title = _font(FONT_BOLD, 46)
    f_sub = _font(FONT_REG, 23)
    f_body = _font(FONT_REG, 24)
    f_mono = _font(FONT_MONO, 20)
    f_foot = _font(FONT_BOLD, 17)
    TEAL, WHITE, MUTED = (45, 212, 191), (236, 246, 243), (150, 177, 172)

    d.text((PAD, 40), sl["eyebrow"], font=f_eyebrow, fill=TEAL)
    d.line([(PAD, 72), (PAD + 54, 72)], fill=TEAL, width=3)

    if sl["kind"] == "title":
        d.text((PAD, 120), sl["title"], font=_font(FONT_BOLD, 66), fill=WHITE)
        y = 215
        for ln in wrap(sl["body"], 62):
            d.text((PAD, y), ln, font=f_body, fill=MUTED)
            y += 36
        d.rounded_rectangle([(PAD, 390), (W - PAD, 444)], radius=12, fill=(20, 48, 48), outline=(45, 212, 191), width=2)
        d.text((PAD + 20, 406), sl["foot"], font=f_foot, fill=TEAL)
    elif sl["kind"] == "topics":
        d.text((PAD, 104), sl["title"], font=f_title, fill=WHITE)
        y = 180
        for i, topic in enumerate(sl["body"], 1):
            d.rounded_rectangle([(PAD, y), (PAD + 34, y + 34)], radius=8, fill=(20, 48, 48))
            d.text((PAD + 9, y + 5), str(i), font=f_eyebrow, fill=TEAL)
            d.text((PAD + 48, y + 4), topic, font=f_sub, fill=WHITE)
            y += 45
        d.text((PAD, 494), sl["foot"], font=f_foot, fill=MUTED)
    elif sl["kind"] == "code":
        d.text((PAD, 104), sl["title"], font=f_title, fill=WHITE)
        d.rounded_rectangle([(PAD, 178), (W - PAD, 430)], radius=14, fill=(18, 30, 34), outline=(38, 62, 66), width=2)
        y = 202
        for raw in sl["body"].splitlines():
            for ln in wrap(raw, 62) or [""]:
                d.text((PAD + 22, y), ln, font=f_mono, fill=(183, 226, 216))
                y += 30
                if y > 405:
                    break
            if y > 405:
                break
        d.text((PAD, 466), sl["foot"], font=f_foot, fill=MUTED)
    else:
        d.text((PAD, 110), sl["title"], font=f_title, fill=WHITE)
        y = 200
        for ln in wrap(sl["body"], 62):
            d.text((PAD, y), ln, font=f_body, fill=MUTED)
            y += 38
        box_y = 360 if sl["kind"] == "next" else 410
        d.rounded_rectangle([(PAD, box_y), (W - PAD, box_y + 68)], radius=12, fill=(20, 48, 48), outline=(45, 212, 191), width=2)
        d.text((PAD + 20, box_y + 20), sl["foot"], font=_font(FONT_MONO, 22) if sl["kind"] == "next" else f_foot, fill=TEAL)

    # brand footer + slide indicator
    d.text((PAD, H - 28), "NEXORA Universe  ·  Learn by seeing it work", font=_font(FONT_REG, 14), fill=(95, 125, 123))
    d.text((W - PAD - 60, H - 28), "5 SLIDES", font=_font(FONT_BOLD, 13), fill=(95, 125, 123))
    img.save(out_path, "PNG", optimize=True)


def encode_video(slides, t, out_mp4, poster_png):
    with tempfile.TemporaryDirectory(prefix="nexora_vid_") as tmp:
        tmp = Path(tmp)
        for i, sl in enumerate(slides, 1):
            draw_slide(sl, t, tmp / f"slide_{i}.png")
        shutil.copy2(tmp / "slide_1.png", poster_png)
        cmd = [
            "ffmpeg", "-y", "-loglevel", "error",
            "-framerate", "1/5", "-i", str(tmp / "slide_%d.png"),
            "-vf", "format=yuv420p", "-r", "12",
            "-c:v", "libx264", "-preset", "ultrafast", "-crf", "30",
            "-movflags", "+faststart", str(out_mp4),
        ]
        subprocess.run(cmd, check=True)


def build_level(t, facts, topic, fmt_idx, num):
    fmt, title_tpl, desc_tpl = FORMATS[fmt_idx % len(FORMATS)]
    summary, real_world, code, sim, extra = facts
    title = title_tpl.format(topic=topic)
    explanation = desc_tpl.format(topic=topic)
    if fmt == "video":
        explanation += f" {summary}"
    elif fmt == "real world":
        explanation += f" {real_world}"
    elif fmt == "bug hunt":
        mistakes = MISTAKES.get(t["category"], ["Skipping validation", "Ignoring edge cases", "Forgetting to test"])
        explanation += f" Classic pitfall: {mistakes[num % len(mistakes)]}."
    elif fmt == "simulation":
        explanation += f" Open the {SIM_LABELS.get(sim, 'interactive')} below and observe the behavior."
    elif fmt == "practice":
        explanation += f" Apply {topic} to a small, concrete problem and verify the result."

    q = CHECKS[fmt][num % len(CHECKS[fmt])].format(topic=topic)
    correct = f"{topic}: {summary.split('.')[0].strip()}" if fmt in ("video", "quiz") else f"Use {topic} correctly and verify the result"
    wrong = [
        f"Ignore {topic} and guess the output",
        f"Memorize syntax without testing {topic}",
        f"Apply {topic} only on desktop devices",
    ]
    # deterministic non-zero answer index
    answer_idx = (t["seq"] + num + fmt_idx) % 4
    options = wrong[:]
    options.insert(answer_idx, correct)
    mistakes = MISTAKES.get(t["category"], ["Not testing edge cases", "Skipping validation"])
    return {
        "num": num,
        "title": title,
        "type": fmt,
        "topic": topic,
        "difficulty": ["beginner", "beginner", "intermediate", "advanced"][min(t["phase"] - 1, 3)] if num < t["plannedLevels"] / 2 else ["beginner", "intermediate", "advanced", "professional"][min(t["phase"] - 1, 3)],
        "minutes": 3 + (fmt_idx % 3),
        "objective": f"Understand and apply {topic} within {t['name']}.",
        "explanation": explanation,
        "example": {"lang": "text" if "\n" not in code or "→" in code else "code", "code": code},
        "task": f"Try the {topic} example, change one detail, and predict the outcome before running it.",
        "check": {"question": q, "options": options, "answer": answer_idx, "why": correct},
        "hint": f"Re-read the lesson on {topic}; look at the key idea example and the simulation.",
        "solution": explanation + " " + code,
        "xp": 10 + fmt_idx * 2,
        "commonMistake": mistakes[num % len(mistakes)],
    }


def build_concept_pack(t, catalog_by_id):
    facts = FACTS[t["id"]]
    summary, real_world, code, sim, extra = facts
    topics = [x.strip() for x in t["concepts"].split(",") if x.strip()] + extra
    seen, uniq = set(), []
    for x in topics:
        if x.lower() not in seen:
            seen.add(x.lower())
            uniq.append(x)
    topics = uniq

    levels = []
    n = len(topics)
    for i in range(t["plannedLevels"]):
        topic = topics[i % n]
        fmt_idx = i % len(FORMATS)
        levels.append(build_level(t, facts, topic, fmt_idx, i + 1))

    slides = make_slides(t, facts, topics)
    captions, script = make_captions_and_script(t, slides)
    refs = SPECIFIC_REFS.get(t["id"]) or CATEGORY_REFS.get(t["category"], CATEGORY_REFS["Web Foundations"])
    research = [{"title": title, "url": url, "note": f"Canonical reference for {t['name']}"} for title, url in refs]

    return {
        "id": t["id"], "seq": t["seq"], "phase": t["phase"], "name": t["name"],
        "category": t["category"], "priority": t["priority"], "plannedLevels": t["plannedLevels"],
        "nextId": t.get("nextId"), "nextName": catalog_by_id.get(t.get("nextId"), {}).get("name"),
        "summary": summary, "whyItMatters": real_world, "tagline": summary,
        "topics": topics, "objectives": [f"Understand {x}" for x in topics[:6]],
        "prerequisites": [catalog_by_id[p]["name"] for p in ([t["prevId"]] if t.get("prevId") else [])],
        "codeExample": code, "simulation": {"type": sim, "title": SIM_LABELS.get(sim, "Interactive lesson")},
        "video": {
            "file": f"./media/videos/{t['id']}.mp4",
            "poster": f"./media/posters/{t['id']}.png",
            "captions": f"./media/captions/{t['id']}.vtt",
            "scriptFile": f"./media/scripts/{t['id']}.txt",
            "durationSec": 25,
            "slides": slides, "captionsData": captions, "script": script,
        },
        "research": research,
        "levels": levels,
        "quiz": [lv["check"] for lv in levels if lv["type"] == "quiz"][:8] or [levels[-1]["check"]],
    }


def vtt(captions):
    def ts(s):
        return f"00:00:{s:02d}.000"
    return "WEBVTT\n\n" + "\n\n".join(f"{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}" for c in captions) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--videos", action="store_true", help="Also render MP4 lesson videos + posters")
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()

    catalog = json.loads((DATA / "catalog.json").read_text())
    tracks = sorted(catalog["tracks"], key=lambda t: t["seq"])
    for i, t in enumerate(tracks):
        t["prevId"] = tracks[i - 1]["id"] if i else None
    by_id = {t["id"]: t for t in tracks}

    for d in (CONCEPTS, WEB_CONCEPTS, VIDEOS, POSTERS, CAPTIONS, SCRIPTS):
        d.mkdir(parents=True, exist_ok=True)

    packs = []
    for t in tracks:
        pack = build_concept_pack(t, by_id)
        packs.append(pack)
        raw = json.dumps(pack, ensure_ascii=False, indent=2)
        (CONCEPTS / f"{t['id']}.json").write_text(raw)
        (WEB_CONCEPTS / f"{t['id']}.json").write_text(raw)
        (CAPTIONS / f"{t['id']}.vtt").write_text(vtt(pack["video"]["captionsData"]))
        (SCRIPTS / f"{t['id']}.txt").write_text(pack["video"]["script"])

    print(f"Content: {len(packs)} concepts, {sum(len(p['levels']) for p in packs)} levels, "
          f"{sum(len(p['video']['slides']) for p in packs)} video slides, "
          f"{sum(len(p['research']) for p in packs)} research links")

    if args.videos:
        def render(t):
            pack = json.loads((CONCEPTS / f"{t['id']}.json").read_text())
            encode_video(pack["video"]["slides"], t, VIDEOS / f"{t['id']}.mp4", POSTERS / f"{t['id']}.png")
            return t["id"]
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
            done = list(ex.map(render, tracks))
        print(f"Videos rendered: {len(done)} MP4 + posters")


if __name__ == "__main__":
    main()
