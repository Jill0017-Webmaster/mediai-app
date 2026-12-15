#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# stop.sh — Stop All MediAI Services
# ─────────────────────────────────────────────────────────────────────────────

echo "=================================================="
echo "🛑 Stopping all MediAI Website & API Services..."
echo "=================================================="

# Kill processes running on ports 8000, 3000, 8501
lsof -ti:8000 | xargs kill -9 2>/dev/null
lsof -ti:3000 | xargs kill -9 2>/dev/null
lsof -ti:8501 | xargs kill -9 2>/dev/null

pkill -f "uvicorn main:app" 2>/dev/null
pkill -f "vite --port 3000" 2>/dev/null
pkill -f "streamlit" 2>/dev/null

echo "✅ All MediAI services are now OFF!"
echo "   - React UI (Port 3000)  : OFF 🔴"
echo "   - FastAPI (Port 8000)   : OFF 🔴"
echo "=================================================="
