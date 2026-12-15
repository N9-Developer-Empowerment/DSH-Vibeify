#!/usr/bin/env bash
set -euo pipefail

script_directory="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
tested_version="$(node -p "require(process.argv[1]).peerDependencies['@deepseek-ai/dsh-agent']" "$script_directory/../plugins/dsh-vibeify/package.json")"
target_version="${DSH_VERSION:-$tested_version}"
replace=false
use_latest=false
if [[ "${1:-}" == "--replace" ]]; then
  replace=true
elif [[ "${1:-}" == "--latest" ]]; then
  replace=true
  use_latest=true
elif [[ $# -gt 0 ]]; then
  echo "Usage: $0 [--replace|--latest]" >&2
  exit 2
fi

for command_name in node npm; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "Missing $command_name. Install Node.js 24.9.0 or newer, then retry." >&2
    exit 1
  fi
done

if [[ "$use_latest" == true ]]; then
  target_version="$(npm view @deepseek-ai/dsh@latest version)"
  if [[ -z "$target_version" ]]; then
    echo "The official npm registry did not return a DSH latest version." >&2
    exit 1
  fi
fi

if ! node -e 'const [major,minor]=process.versions.node.split(".").map(Number);process.exit((major===24&&minor>=9)||major>24?0:1)'; then
  echo "Node.js 24.9.0 or later, is required; found $(node --version)." >&2
  exit 1
fi

if command -v dsh >/dev/null 2>&1; then
  current_version="$(dsh --version)"
  if [[ "$current_version" == "$target_version" ]]; then
    echo "DeepSeek Harness $target_version is already the latest requested version."
    exit 0
  fi
  if [[ "$replace" != true ]]; then
    echo "DeepSeek Harness $current_version is installed; Vibeify is tested with $target_version." >&2
    echo "After DSH is idle and stopped, run '$0 --replace' for the version tested with this release." >&2
    exit 2
  fi
fi

if command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:"${DSH_PORT:-3080}" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Finish active work and stop the current DSH web server before installing a different runtime." >&2
  exit 2
fi

echo "Installing @deepseek-ai/dsh@$target_version globally..."
npm install --global "@deepseek-ai/dsh@$target_version"

installed_version="$(dsh --version)"
if [[ "$installed_version" != "$target_version" ]]; then
  echo "DSH version verification failed: expected $target_version, found $installed_version." >&2
  exit 1
fi

echo "DeepSeek Harness $installed_version is installed."
echo "Next: run ./scripts/install-vibeify.sh; auto preserves the current mode. Use --provider deepseek-codex for DeepSeek leadership with OpenAI support."
