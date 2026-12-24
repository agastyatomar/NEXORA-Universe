"""NEXORA Universe CLI — local server + one-by-one concept installer (Basic → Professional)."""
import argparse
import contextlib
import json
import os
import socket
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from . import __version__, state

CORE_DIR = Path(__file__).resolve().parent
WEB_DIR = CORE_DIR / "web"
DATA_DIR = CORE_DIR / "data"
PHASE_NAMES = {1: "Basic (Beginner)", 2: "Intermediate", 3: "Advanced", 4: "Professional"}


def _find_free_port(preferred: int) -> int:
    with contextlib.closing(socket.socket(socket.AF_INET, socket.SOCK_STREAM)) as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            s.bind(("127.0.0.1", preferred))
            return preferred
        except OSError:
            pass
    with contextlib.closing(socket.socket(socket.AF_INET, socket.SOCK_STREAM)) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class AppHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript",
        ".json": "application/json",
        ".webmanifest": "application/manifest+json",
        ".svg": "image/svg+xml",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _local_only(self):
        # mutating API is only allowed when serving on loopback
        return self.server.server_address[0] in ("127.0.0.1", "::1", "localhost")

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/data/state.json":
            return self._json(state.get_state())
        if path == "/api/health":
            return self._json({"ok": True, "version": __version__, "mode": "live", "config": str(state.CONFIG_FILE)})
        if path.startswith("/api/concept/"):
            cid = path.rsplit("/", 1)[-1]
            pack = state.installed_pack(cid)
            if not pack:
                return self._json({"error": "Concept not installed", "command": f"nexora install {cid}"}, 404)
            return self._json(pack)
        return super().do_GET()

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        if path not in ("/api/complete", "/api/install", "/api/install-next", "/api/level-done", "/api/setup-phase"):
            return self._json({"error": "Not found"}, 404)
        if not self._local_only():
            return self._json({"error": "Use the CLI on this device to change installs (nexora install <id>)."}, 403)
        try:
            length = int(self.headers.get("Content-Length", 0))
            payload = json.loads(self.rfile.read(length) or b"{}") if length else {}
        except Exception:
            payload = {}
        try:
            if path == "/api/complete":
                st = state.complete_concept(payload.get("id"))
            elif path == "/api/install-next":
                st = state.next_step()
            elif path == "/api/level-done":
                st = state.level_done(payload.get("id"), payload.get("num"), payload.get("xp", 10))
            elif path == "/api/setup-phase":
                st = state.install_phase(int(payload.get("phase", 1)))
            else:
                st = state.install_concept(payload.get("id"))
            return self._json({"ok": True, "state": st})
        except SystemExit as e:
            return self._json({"ok": False, "error": str(e)}, 400)

    def log_message(self, fmt, *args):
        print(f"[nexora] {self.address_string()} - {fmt % args}")


def _print_next(st, just_done=None):
    if just_done:
        print(f"\n✅ {just_done}")
    cur = st.get("current") or st.get("next")
    if cur:
        pack = state.installed_pack(cur["id"])
        lv = f" · {pack['plannedLevels']} levels + video ready" if pack else ""
        print(f"   Current concept: #{cur['seq']} {cur['name']}  (Phase {cur['phase']} — {PHASE_NAMES[cur['phase']]}){lv}")
        print(f"   Study it, then complete:  nexora complete {cur['id']}")
    if st.get("next"):
        nxt = st["next"]
        print(f"   Next step:  {st['installCommand']}   (#{nxt['seq']} {nxt['name']})")
    else:
        print("\n🎉 All 120 concepts complete! You've reached Pro level.")
    print(f"   Progress: {st['completedCount']}/{st['total']} completed · {st['installedCount']} installed\n")


def cmd_status(_args):
    st = state.get_state()
    catalog = state.load_catalog()
    tracks = state.ordered_tracks(catalog)
    installed, completed = set(st["installed"]), set(st["completed"])
    print(f"\nNEXORA Universe — {st['completedCount']}/{st['total']} concepts completed  (one-by-one ladder)\n")
    for ph in (1, 2, 3, 4):
        pts = [t for t in tracks if t["phase"] == ph]
        print(f"  Phase {ph} — {PHASE_NAMES[ph]}")
        for t in pts:
            mark = "✔ completed" if t["id"] in completed else ("◉ installed" if t["id"] in installed else ("→ next" if st["nextId"] == t["id"] else "  locked"))
            print(f"    #{t['seq']:>3}  {t['name']:<38} {mark}")
        print()
    _print_next(st)


def cmd_phases(_args):
    catalog = state.load_catalog()
    st = state.get_state(catalog)
    installed = set(st["installed"])
    print("\nNEXORA Universe — Phases (Basic → Professional)\n")
    for p in catalog.get("phases", []):
        pts = [t for t in catalog["tracks"] if t["phase"] == p["phase"]]
        done = sum(1 for t in pts if t["id"] in st["completed"])
        inst = sum(1 for t in pts if t["id"] in installed)
        print(f"  Phase {p['phase']}: {p['name']}")
        print(f"           {p['tracks']} concepts · {p['plannedLevels']} planned levels · {done} completed / {inst} installed")
        print(f"           {p['desc']}\n")
    print("One-by-one (default): nexora install  |  nexora complete  |  nexora next  |  nexora status")
    print("Bulk phase (optional): nexora setup --phase 1..4 or all")
    print("Run locally:           nexora serve\n")


def cmd_install(args):
    catalog = state.load_catalog()
    st = state.install_concept(args.concept, catalog)
    cur = st["current"]
    _print_next(st, f"Installed #{cur['seq']} {cur['name']}" if cur else "Installed")


def cmd_complete(args):
    catalog = state.load_catalog()
    st = state.complete_concept(args.concept, catalog)
    _print_next(st, "Concept completed ✅ — here is the command for the next one:")


def cmd_next(_args):
    catalog = state.load_catalog()
    st = state.next_step(catalog)
    _print_next(st, "Moved to the next concept ✅")


def cmd_setup(args):
    if args.phase:
        try:
            ph = int(args.phase)
            st = state.install_phase(ph)
            _print_next(st, f"Installed Phase {ph} — {PHASE_NAMES.get(ph, '')}")
            return
        except ValueError:
            pass
    st = state.install_concept(args.concept)
    _print_next(st, "Installed concept")


def cmd_catalog(_args):
    catalog = state.load_catalog()
    st = state.get_state(catalog)
    print("\nNEXORA Universe — All concepts (one-by-one order)\n")
    for t in state.ordered_tracks(catalog):
        mark = "✔" if t["id"] in st["completed"] else ("◉" if t["id"] in st["installed"] else " ")
        print(f"  {mark} #{t['seq']:>3}  [P{t['phase']}] {t['name']:<36} {t['plannedLevels']:>3} levels   nexora install {t['id']}")
    print()


def cmd_serve(args):
    if not WEB_DIR.exists():
        raise SystemExit(f"Web assets not found at {WEB_DIR}")
    st = state.get_state()
    os.chdir(WEB_DIR)
    port = _find_free_port(args.port)
    host = args.host
    server = ThreadingHTTPServer((host, port), AppHandler)
    url = f"http://{host}:{port}/"
    print("\n🚀 NEXORA Universe is running")
    print(f"   Local:    {url}")
    print(f"   Network:  http://<your-ip>:{port}/  (use --host 0.0.0.0 for LAN devices)")
    print(f"   Ladder:   {st['completedCount']}/{st['total']} completed · next: {st['installCommand']}")
    print("   Commands: nexora status | nexora install | nexora complete | nexora next")
    print("\nPress Ctrl+C to stop.\n")
    if not args.no_open:
        with contextlib.suppress(Exception):
            webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping NEXORA Universe...")
    finally:
        server.server_close()


def main(argv=None):
    p = argparse.ArgumentParser(
        prog="nexora",
        description="NEXORA Universe — 1000+ level coding platform. Install one concept at a time, complete it, then get the command for the next.",
    )
    sub = p.add_subparsers(dest="cmd")

    s = sub.add_parser("serve", help="Start local NEXORA server (default)")
    s.add_argument("--port", type=int, default=8777)
    s.add_argument("--host", default="127.0.0.1", help="Use 0.0.0.0 to allow LAN devices")
    s.add_argument("--no-open", action="store_true")

    ins = sub.add_parser("install", help="Install ONE concept (default: next in sequence)")
    ins.add_argument("concept", nargs="?", help="Concept id, number, or name (e.g. html, 2, 'Python')")

    comp = sub.add_parser("complete", help="Mark current concept complete & show next install command")
    comp.add_argument("concept", nargs="?")

    sub.add_parser("next", help="Complete current + install next concept in one step")
    sub.add_parser("status", help="Show full 120-concept ladder & next command")
    sub.add_parser("catalog", help="List all concepts with their install commands")
    sub.add_parser("phases", help="Show the 4 phases (Basic → Professional)")

    ss = sub.add_parser("setup", help="Install a single concept (default) or a whole phase (--phase N)")
    ss.add_argument("concept", nargs="?")
    ss.add_argument("--phase", help="Optional bulk install: 1,2,3,4 or all")

    p.add_argument("--version", action="store_true")
    p.add_argument("--port", type=int, default=8777)
    p.add_argument("--host", default="127.0.0.1")
    p.add_argument("--no-open", action="store_true")

    args = p.parse_args(argv)
    if args.version:
        from . import __version__
        print(__version__)
        return 0

    handlers = {
        "serve": cmd_serve,
        "install": cmd_install,
        "complete": cmd_complete,
        "next": cmd_next,
        "status": cmd_status,
        "catalog": cmd_catalog,
        "phases": cmd_phases,
        "setup": cmd_setup,
    }
    cmd = args.cmd or "serve"
    return handlers[cmd](args)


if __name__ == "__main__":
    raise SystemExit(main())
