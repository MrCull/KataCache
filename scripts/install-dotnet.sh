#!/usr/bin/env bash
# Installs the .NET 11 SDK into ~/.dotnet-sdk from the official dotnet/sdk image
# on mcr.microsoft.com, for sandboxes where builds.dotnet.microsoft.com is blocked.
# Then adds the wasm-tools workload (from nuget.org), which the runner needs to
# link SQLite into .NET. Skips each step that is already done.
#
#   bash scripts/install-dotnet.sh   # then: export DOTNET_ROOT=~/.dotnet-sdk PATH=~/.dotnet-sdk:$PATH
set -euo pipefail

dest="${DOTNET_INSTALL_DIR:-$HOME/.dotnet-sdk}"

add_workload() {
  if ! DOTNET_NOLOGO=1 "$dest/dotnet" workload list | grep -q '^wasm-tools\b'; then
    DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1 "$dest/dotnet" workload install wasm-tools
  fi
}

if "$dest/dotnet" --list-sdks 2>/dev/null | grep -q '^11\.'; then
  add_workload
  exit 0
fi

registry=https://mcr.microsoft.com/v2/dotnet/sdk
index="$(curl -fsSL -H 'Accept: application/vnd.docker.distribution.manifest.list.v2+json, application/vnd.oci.image.index.v1+json' "$registry/manifests/11.0")"
digest="$(jq -r '.manifests[] | select(.platform.os == "linux" and .platform.architecture == "amd64") | .digest' <<<"$index")"
layers="$(curl -fsSL -H 'Accept: application/vnd.docker.distribution.manifest.v2+json, application/vnd.oci.image.manifest.v1+json' "$registry/manifests/$digest" | jq -r '.layers[].digest')"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
for layer in $layers; do
  # Each layer is a gzipped tar; only the SDK folder matters, and most layers don't have it.
  curl -fsSL "$registry/blobs/$layer" | tar -xz -C "$tmp" --wildcards 'usr/share/dotnet/*' 2>/dev/null || true
done
[ -x "$tmp/usr/share/dotnet/dotnet" ] || { echo "install-dotnet: no SDK found in the dotnet/sdk:11.0 image" >&2; exit 1; }

rm -rf "$dest"
mkdir -p "$(dirname "$dest")"
mv "$tmp/usr/share/dotnet" "$dest"
"$dest/dotnet" --list-sdks
add_workload
