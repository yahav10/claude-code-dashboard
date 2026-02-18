#!/bin/bash
set -e

echo "Building claude-session-intelligence..."

# Build packages in dependency order
echo "  → shared-types"
pnpm --filter @csi/shared-types build

echo "  → cost-engine"
pnpm --filter @csi/cost-engine build

echo "  → session-parser"
pnpm --filter @csi/session-parser build

echo "  → insights-engine"
pnpm --filter @csi/insights-engine build

echo "  → server"
pnpm --filter @csi/server build

echo "  → web (Vite production build)"
pnpm --filter @csi/web build

echo "  → cli"
pnpm --filter claude-session-intelligence build

echo ""
echo "Build complete!"
