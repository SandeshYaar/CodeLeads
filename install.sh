#!/usr/bin/env bash
# Leading1 Single-Command Installer (macOS / Linux)
# Usage: curl -fsSL https://raw.githubusercontent.com/SandeshYaar/Leading1/main/install.sh | bash

set -e

echo ""
echo "============================================="
echo "  Leading1 Installer — Free Google Maps Scraper"
echo "  By SandeshYaar | MIT Open-Source License"
echo "============================================="
echo ""

if ! command -v git >/dev/null 2>&1; then
  echo "[ERROR] Git is not installed. Please install Git first."
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js 18+ is not installed. Please install Node.js from https://nodejs.org"
  exit 1
fi

TARGET_DIR="Leading1"

if [ ! -d "$TARGET_DIR" ]; then
  echo "[1/3] Cloning Leading1 repository..."
  git clone https://github.com/SandeshYaar/Leading1.git "$TARGET_DIR"
else
  echo "[1/3] Existing Leading1 folder found. Updating..."
  git -C "$TARGET_DIR" pull origin main
fi

cd "$TARGET_DIR"

echo "[2/3] Installing dependencies, Playwright Chromium, and local AI (Ollama)..."
npm run setup

echo ""
echo "[3/3] Setup complete!"
echo ""
echo "To launch Leading1:"
echo "  cd Leading1"
echo "  npm start            # Web app (http://localhost:4000)"
echo "  npm run electron:dev # Desktop app"
echo ""
