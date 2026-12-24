# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| `0.3.x` | ✅ |
| `< 0.3` | ❌ |

## Reporting a vulnerability

Please **do not open a public issue** for a security vulnerability.

Report it privately via GitHub's **Security → Report a vulnerability** tab on this repository (or contact the maintainer via `@agastyatomar`). Include:

- Affected version / commit
- Steps to reproduce
- Potential impact
- Suggested fix (optional)

You'll get an acknowledgement within 72 hours. We will coordinate disclosure and credit reporters who wish to be named.

## Security model

- NEXORA Universe is **local-first**: progress lives in `~/.nexora-universe/`, no account or cloud backend.
- Mutating local APIs (`/api/install`, `/api/complete`, `/api/level-done`, `/api/setup-phase`) are **loopback-only** (`127.0.0.1` / `::1`) and return `403` on LAN/hosts.
- External links (YouTube, research docs) are opened with `rel="noopener"`.
- The PWA service worker only caches same-origin assets.
