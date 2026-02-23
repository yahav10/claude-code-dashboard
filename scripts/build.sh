#!/bin/bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CLI_DIR="$ROOT_DIR/packages/cli"

echo "Building claude-code-insights..."
echo ""

# 1. Build the web frontend (Vite production build)
echo "  → web (Vite production build)"
pnpm --filter @csi/web build

# 2. Bundle the CLI + server into a single distributable
echo "  → cli + server (tsup bundle)"
pnpm --filter claude-code-insights build

# 3. Copy web assets into the CLI dist for publishing
echo "  → copying web assets into CLI dist"
rm -rf "$CLI_DIR/dist/web"
cp -r "$ROOT_DIR/apps/web/dist" "$CLI_DIR/dist/web"

# 4. Copy README into CLI package for npm
echo "  → copying README"
cp "$ROOT_DIR/README.md" "$CLI_DIR/README.md"

echo ""
echo "Build complete!"
echo ""
echo "To test locally:"
echo "  node packages/cli/dist/index.js"
echo ""
echo "To publish:"
echo "  cd packages/cli && npm publish"
