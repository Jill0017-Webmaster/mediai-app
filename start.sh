#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# start.sh — 1-Click Startup Script for MediAI FastAPI & Modern React UI
# ─────────────────────────────────────────────────────────────────────────────

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

PYTHON_BIN="/opt/anaconda3/bin/python"

echo "=================================================="
echo "🏥 Starting MediAI FastAPI Backend & Modern React UI..."
echo "=================================================="

# Kill any existing processes on ports 8000, 3000, 8501
lsof -ti:8000 | xargs kill -9 2>/dev/null
lsof -ti:3000 | xargs kill -9 2>/dev/null
lsof -ti:8501 | xargs kill -9 2>/dev/null

echo "⚡ Launching FastAPI Backend on http://localhost:8000 ..."
$PYTHON_BIN -m uvicorn main:app --host 0.0.0.0 --port 8000 &
FASTAPI_PID=$!

sleep 3

echo "🎨 Launching Modern React UI on http://localhost:3000 ..."
cd "$PROJECT_DIR/frontend"
npm run dev &
REACT_PID=$!

sleep 3

# Automatically open the NEW React UI in browser
open http://localhost:3000 2>/dev/null || true

echo ""
echo "=================================================="
echo "✅ MediAI System is RUNNING!"
echo "   - 🎨 Modern React UI : http://localhost:3000"
echo "   - ⚡ FastAPI Backend : http://localhost:8000/docs"
echo "=================================================="
echo "Press CTRL+C in this terminal anytime to turn OFF."
echo ""

wait $FASTAPI_PID $REACT_PID
