"""Sequential one-concept-at-a-time install & completion state for NEXORA Universe."""
import json
import os
import shutil
from pathlib import Path

CORE_DIR = Path(__file__).resolve().parent
DATA_DIR = CORE_DIR / "data"
CONFIG_DIR = Path(os.environ.get("NEXORA_HOME", Path.home() / ".nexora-universe"))
CONFIG_FILE = CONFIG_DIR / "config.json"
PROGRESS_FILE = CONFIG_DIR / "progress.json"
CONCEPTS_DIR = CONFIG_DIR / "installed" / "concepts"
PACKS_DIR = DATA_DIR / "concepts"


def load_catalog():
    return json.loads((DATA_DIR / "catalog.json").read_text())


def load_config():
    if CONFIG_FILE.exists():
        try:
            return json.loads(CONFIG_FILE.read_text())
        except Exception:
            return {}
    return {}


def save_config(cfg):
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    CONFIG_FILE.write_text(json.dumps(cfg, indent=2))


def ordered_tracks(catalog=None):
    catalog = catalog or load_catalog()
    return sorted(catalog["tracks"], key=lambda t: t.get("seq", 999))


def by_id(catalog=None):
    return {t["id"]: t for t in ordered_tracks(catalog)}


def resolve_concept(value, catalog=None):
    """Accept id, seq number, or name fragment."""
    tracks = ordered_tracks(catalog)
    value = (value or "").strip().lower()
    if not value:
        return None
    for t in tracks:
        if t["id"] == value or str(t.get("seq")) == value:
            return t
    matches = [t for t in tracks if value in t["name"].lower()]
    return matches[0] if len(matches) == 1 else None


def get_state(catalog=None):
    """Return normalized progress state with current + next concept and exact commands."""
    catalog = catalog or load_catalog()
    tracks = ordered_tracks(catalog)
    ids = [t["id"] for t in tracks]
    cfg = load_config()
    installed = [i for i in cfg.get("installed", []) if i in ids]
    completed = [i for i in cfg.get("completed", []) if i in ids]

    # bootstrap: first concept installed by default, nothing completed yet
    if not installed:
        installed = [ids[0]]
        cfg["installed"] = installed
        cfg.setdefault("completed", [])
        cfg.setdefault("mode", "one-by-one")
        save_config(cfg)

    # Ladder head = first not-completed concept in strict sequence, even if
    # another concept was pre-installed by id/name/phase.
    next_track = next((t for t in tracks if t["id"] not in completed), None)
    current = next_track["id"] if next_track else None
    install_cmd = f"nexora install {next_track['id']}" if next_track else "nexora phases  # all 120 concepts complete 🎉"
    complete_cmd = f"nexora complete {current}" if current else None

    progress = load_progress()
    return {
        "total": len(tracks),
        "installed": installed,
        "completed": completed,
        "installedCount": len(installed),
        "completedCount": len(completed),
        "currentId": current,
        "current": by_id(catalog).get(current),
        "nextId": next_track["id"] if next_track else None,
        "next": next_track,
        "installCommand": install_cmd,
        "completeCommand": complete_cmd,
        "levelsDone": progress.get("levelsDone", {}),
        "xp": progress.get("xp", 0),
        "config": str(CONFIG_FILE),
        "mode": cfg.get("mode", "one-by-one"),
    }


def load_progress():
    if PROGRESS_FILE.exists():
        try:
            return json.loads(PROGRESS_FILE.read_text())
        except Exception:
            return {}
    return {}


def save_progress(data):
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    PROGRESS_FILE.write_text(json.dumps(data, indent=2))


def level_done(concept_id, num, xp=10):
    """Record a completed level inside an installed concept."""
    st = get_state()
    if concept_id not in st["installed"]:
        raise SystemExit(f"Concept '{concept_id}' is not installed yet. Run: nexora install {concept_id}")
    prog = load_progress()
    done = prog.setdefault("levelsDone", {})
    levels = done.setdefault(concept_id, [])
    num = int(num)
    if num not in levels:
        levels.append(num)
        levels.sort()
        prog["xp"] = prog.get("xp", 0) + int(xp)
        save_progress(prog)
    return get_state()


def installed_pack(concept_id):
    """Return the full installed concept pack (levels, video, research)."""
    path = CONCEPTS_DIR / f"{concept_id}.json"
    if not path.exists():
        return None
    return json.loads(path.read_text())


def install_concept(concept_id=None, catalog=None):
    """Install exactly one concept (or the next in sequence) into NEXORA_HOME."""
    catalog = catalog or load_catalog()
    tracks = ordered_tracks(catalog)
    state = get_state(catalog)

    if concept_id:
        t = resolve_concept(concept_id, catalog)
        if not t:
            raise SystemExit(f"Unknown concept: {concept_id}. Try 'nexora status' or 'nexora catalog'.")
    else:
        t = state["next"]
        if not t:
            print("🎉 You've completed every concept in NEXORA Universe!")
            return get_state(catalog)

    cid = t["id"]
    CONCEPTS_DIR.mkdir(parents=True, exist_ok=True)
    out = CONCEPTS_DIR / f"{cid}.json"
    pack_file = PACKS_DIR / f"{cid}.json"
    shutil.copy2(pack_file, out) if pack_file.exists() else out.write_text(json.dumps(t, ensure_ascii=False, indent=2))

    cfg = load_config()
    ids = {t["id"] for t in tracks}
    installed = [i for i in cfg.get("installed", []) if i in ids and i != cid]
    cfg["installed"] = sorted(installed + [cid], key=lambda i: by_id(catalog)[i]["seq"])
    cfg["mode"] = "one-by-one"
    save_config(cfg)
    return get_state(catalog)


def complete_concept(concept_id=None, catalog=None):
    """Mark a concept complete and reveal the exact command for the next one."""
    catalog = catalog or load_catalog()
    state = get_state(catalog)
    if concept_id:
        t = resolve_concept(concept_id, catalog)
        if not t:
            raise SystemExit(f"Unknown concept: {concept_id}")
        cid = t["id"]
    else:
        cid = state["currentId"]
        if not cid:
            print("No active concept to complete — install one with 'nexora install'.")
            return state

    # completing installs the concept first if needed
    install_concept(cid, catalog)

    cfg = load_config()
    completed = [i for i in cfg.get("completed", []) if i != cid]
    cfg["completed"] = sorted(completed + [cid], key=lambda i: by_id(catalog)[i]["seq"])
    save_config(cfg)
    return get_state(catalog)


def next_step(catalog=None):
    """Complete current (if installed) and install the very next concept in one command."""
    state = get_state(catalog)
    if state["currentId"]:
        state = complete_concept(state["currentId"], catalog)
    return install_concept(None, catalog)


def install_phase(phase, catalog=None):
    """Optional bulk install of a whole phase (power-user path)."""
    catalog = catalog or load_catalog()
    tracks = [t for t in ordered_tracks(catalog) if t["phase"] == phase]
    if not tracks:
        raise SystemExit(f"Unknown phase: {phase}")
    CONCEPTS_DIR.mkdir(parents=True, exist_ok=True)
    for t in tracks:
        pack_file = PACKS_DIR / f"{t['id']}.json"
        if pack_file.exists():
            shutil.copy2(pack_file, CONCEPTS_DIR / f"{t['id']}.json")
        else:
            (CONCEPTS_DIR / f"{t['id']}.json").write_text(json.dumps(t, ensure_ascii=False, indent=2))
    cfg = load_config()
    installed = set(cfg.get("installed", [])) | {t["id"] for t in tracks}
    cfg["installed"] = sorted(installed, key=lambda i: by_id(catalog)[i]["seq"])
    cfg["mode"] = "phased"
    save_config(cfg)
    return get_state(catalog)
