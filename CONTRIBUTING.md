# Contributing to NEXORA Universe ✦

Thanks for helping build the open learning universe for **every computer concept**. Whether you fix a typo, add a live diagram, improve a logo, or contribute a full concept pack — every PR matters.

## Quick start (local dev)

```bash
git clone https://github.com/agastyatomar/NEXORA-Universe.git
cd NEXORA-Universe
python -m nexora_universe serve --port 8777 --no-open
# open http://127.0.0.1:8777
```

No dependencies required for the web app; Python 3.9+ for the CLI.

## Ways to contribute

| Area | Where | How |
|---|---|---|
| **Concept content / levels** | `nexora_universe/data/concepts/<id>.json` | Keep the existing 12-section schema; never add placeholder text. |
| **Real logos** | `scripts/build_logos.py`, `nexora_universe/web/logos/` | Add a Simple Icons slug or a semantic Lucide icon, then run `python scripts/build_logos.py`. |
| **Live diagrams** | `nexora_universe/web/js/diagrams.js` | Add a `DIAGRAMS[id]` topology with node positions, edges, and step narration. |
| **YouTube links / summaries** | `scripts/update_video_link.py` | `python scripts/update_video_link.py <id-or-number> <youtube-url>` — verifies the video and rebuilds the master TXT. |
| **README / docs** | `scripts/build_readme.py` | Regenerate with `python scripts/build_readme.py` so the 120-logo table stays in sync. |
| **Social cover** | `scripts/build_social_cover.py` | Regenerate with `python scripts/build_social_cover.py && rsvg-convert -w 1280 -h 640 assets/social-preview.svg -o assets/social-preview.png`. |
| **UI / PWA** | `nexora_universe/web/css`, `js/`, `sw.js` | Keep all paths relative so the public GitHub Pages subpath works. Bump version in `pyproject.toml`, `__init__.py`, both `catalog.json`, and `sw.js`. |

## Pull request checklist

- [ ] `node --check nexora_universe/web/js/*.js` passes
- [ ] Local smoke test: home, logo wall, a concept page, **📊 Live diagram**, Install page — zero console errors
- [ ] No broken image / video / data paths (relative `./...` only)
- [ ] No placeholder or lorem-ipsum content
- [ ] Master TXT regenerated if concept/video data changed
- [ ] `python scripts/build_readme.py` run if catalog/logos changed

## Code style

- Plain vanilla JS/CSS/HTML — no build step, no runtime dependencies
- Semantic HTML, keyboard-accessible controls, `prefers-reduced-motion` respected
- Concept accent colour via `--concept-accent`, responsive down to 360px

## Community

- Use **Issues** for bugs, feature ideas, and YouTube/concept requests
- Use **Discussions** for study groups, roadmaps, and Show & Tell
- Be kind and constructive — see [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)

Built by **Aadi · [@agastyatomar](https://github.com/agastyatomar)**.
