#!/bin/bash
# Cloud sessions only: installs npm packages and the .NET 11 SDK, so the full
# checks (C# included) run locally. Each install is skipped when already done.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi
cd "${CLAUDE_PROJECT_DIR:-.}"

bash scripts/install-dotnet.sh >&2
# Also on PATH for later shells when this is run by hand (see AGENTS.md).
ln -sf "$HOME/.dotnet-sdk/dotnet" /usr/local/bin/dotnet 2>/dev/null || true
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  echo "export DOTNET_ROOT=\"$HOME/.dotnet-sdk\" PATH=\"$HOME/.dotnet-sdk:\$PATH\" DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1" >> "$CLAUDE_ENV_FILE"
fi

hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  npm install --no-audit --no-fund >&2
  sha256sum .claude/hooks/session-start.sh package.json package-lock.json apps/*/package.json packages/*/package.json 2>/dev/null > "$hashes" || rm -f "$hashes"
fi
