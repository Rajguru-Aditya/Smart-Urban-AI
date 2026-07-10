#!/usr/bin/env bash
# SmartUrban AI — FastAPI backend launcher
# Usage: bash run.sh [--reload]

set -e

cd "$(dirname "$0")"

# Install dependencies if needed
if ! python3 -c "import fastapi" 2>/dev/null; then
  echo "Installing dependencies..."
  pip install -r requirements.txt --break-system-packages -q
fi

echo ""
echo "╔══════════════════════════════════════════════╗"
echo "║       SmartUrban AI  —  FastAPI Backend      ║"
echo "║  WS:   ws://localhost:8000/ws/cameras/all    ║"
echo "║  Docs: http://localhost:8000/docs            ║"
echo "╚══════════════════════════════════════════════╝"
echo ""

uvicorn app.main:app \
  --host 0.0.0.0 \
  --port 8000 \
  --log-level info \
  "$@"
