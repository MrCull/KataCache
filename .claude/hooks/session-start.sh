#!/bin/bash
# Cloud sessions only: installs the Node version in .nvmrc, npm packages and the
# .NET 11 SDK, so the full checks (C# included) run locally. Each install is
# skipped when already done.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi
cd "${CLAUDE_PROJECT_DIR:-.}"

# The container's Node is older than .nvmrc's: put the right major version in /opt/node<major>.
major=$(tr -d 'v \n' < .nvmrc)
node_dir="/opt/node$major"
if [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null)" != "$major" ] && [ ! -x "$node_dir/bin/node" ]; then
  version=$(curl -fsSL https://nodejs.org/dist/index.json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).find(r=>r.version.startsWith('v$major.')).version))")
  mkdir -p "$node_dir"
  curl -fsSL "https://nodejs.org/dist/$version/node-$version-linux-x64.tar.xz" | tar xJ --strip-components=1 -C "$node_dir"
fi
if [ -x "$node_dir/bin/node" ]; then
  export PATH="$node_dir/bin:$PATH"
  if [ -n "${CLAUDE_ENV_FILE:-}" ]; then echo "export PATH=\"$node_dir/bin:\$PATH\"" >> "$CLAUDE_ENV_FILE"; fi
  # Also for later shells when this is run by hand: ~/.local/bin comes before the
  # container's own Node on PATH.
  mkdir -p "$HOME/.local/bin"
  for tool in node npm npx; do ln -sf "$node_dir/bin/$tool" "$HOME/.local/bin/$tool"; done
fi

# jsc (JavaScriptCore, Safari's engine) for npm run challenge:check:java-safari. Best effort.
if ! command -v jsc >/dev/null 2>&1; then
  (apt-get install -y -qq libjavascriptcoregtk-bin || { apt-get update -qq && apt-get install -y -qq libjavascriptcoregtk-bin; }) >&2 || true
fi

bash scripts/install-dotnet.sh >&2
# Also on PATH for later shells when this is run by hand (see AGENTS.md).
ln -sf "$HOME/.dotnet-sdk/dotnet" /usr/local/bin/dotnet 2>/dev/null || true
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  echo "export DOTNET_ROOT=\"$HOME/.dotnet-sdk\" PATH=\"$HOME/.dotnet-sdk:\$PATH\" DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1" >> "$CLAUDE_ENV_FILE"
fi

hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  npm ci --no-audit --no-fund >&2
  sha256sum .claude/hooks/session-start.sh package.json package-lock.json apps/*/package.json packages/*/package.json 2>/dev/null > "$hashes" || rm -f "$hashes"
fi
