#!/usr/bin/env bash
set -e

# Change directory to the root of Cosmic-Browser
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
cd "$DIR"

MODE="${1:-dev}"

case "$MODE" in
  dev|direct)
    echo "⚡ Launching Cosmic directly in Dev Mode (zero packaging, live HMR)..."
    npm run dev -- --noSandbox
    ;;
  unpack)
    echo "📦 Building unpacked Linux binary (dist/linux-unpacked)..."
    npm run unpack
    echo "🚀 Launching unpacked Cosmic binary..."
    npm run start:cosmic
    ;;
  pack)
    echo "🚀 Packing standalone AppImage (dist/Cosmic-1.0.0.AppImage)..."
    npm run pack
    echo "✅ Packaging complete: dist/Cosmic-1.0.0.AppImage"
    ;;
  run|unpacked)
    if [ ! -f "dist/linux-unpacked/Cosmic" ]; then
      echo "⚠️  Unpacked binary not found. Building now..."
      npm run unpack
    fi
    echo "🚀 Launching unpacked Cosmic binary..."
    npm run start:cosmic
    ;;
  appimage)
    if [ ! -f "dist/Cosmic-1.0.0.AppImage" ]; then
      echo "⚠️  AppImage not found. Building now..."
      npm run pack
    fi
    echo "🚀 Launching standalone Cosmic AppImage..."
    ./dist/Cosmic-1.0.0.AppImage --no-sandbox --disable-dev-shm-usage --disable-gpu --ozone-platform=x11
    ;;
  help|--help|-h)
    echo "Cosmic Browser Runner"
    echo ""
    echo "Usage: ./run.sh [mode]"
    echo ""
    echo "Available modes:"
    echo "  dev / direct (default) - Launch directly from source with live reload (zero packaging)"
    echo "  unpack                 - Build unpacked folder and launch immediately"
    echo "  pack                   - Build standalone AppImage package"
    echo "  run / unpacked         - Launch existing unpacked binary"
    echo "  appimage               - Launch standalone AppImage"
    echo ""
    ;;
  *)
    echo "Unknown mode: $MODE"
    echo "Run './run.sh --help' for available modes."
    exit 1
    ;;
esac
