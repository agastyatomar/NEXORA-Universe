#!/usr/bin/env bash
set -e

echo ""
echo "  NEXORA Universe — installer"
echo "  ---------------------------"
echo ""

# pick python
if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "Error: Python 3.9+ is required but not found."
  echo "Install Python from https://python.org and re-run."
  exit 1
fi

echo "Using: $($PY --version 2>&1)"

# ensure pip
if ! $PY -m pip --version >/dev/null 2>&1; then
  echo "Installing pip..."
  $PY -m ensurepip --upgrade >/dev/null 2>&1 || true
fi

REPO_URL="https://github.com/mastijuction525-svg/NEXORA-Universe.git"
if [ -f "./pyproject.toml" ] && grep -q 'name = "nexora-universe"' ./pyproject.toml; then
  echo "Installing nexora-universe from local checkout..."
  $PY -m pip install --upgrade .
else
  echo "Installing nexora-universe from GitHub..."
  $PY -m pip install --upgrade "git+${REPO_URL}@main"
fi

# optional: install a specific concept / phase passed as args
# e.g. curl ... | bash -s -- html     or     NEXORA_PHASE=1 curl ... | bash
CONCEPT="${1:-${NEXORA_CONCEPT:-}}"
PHASE="${NEXORA_PHASE:-}"
if [ -n "$CONCEPT" ]; then
  nexora install "$CONCEPT"
elif [ -n "$PHASE" ]; then
  nexora setup --phase "$PHASE"
fi

echo ""
echo "✅ Installed! Starting NEXORA Universe (Concept #1 by default)..."
echo "   Learn one concept → complete it → get the command for the next one."
echo ""
exec nexora
