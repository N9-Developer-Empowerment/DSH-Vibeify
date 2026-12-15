#!/usr/bin/env bash
set -euo pipefail

provider_mode="auto"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --provider)
      provider_mode="${2:-}"
      shift 2
      ;;
    *)
      echo "Usage: $0 [--provider auto|deepseek|deepseek-codex|chatgpt]" >&2
      exit 2
      ;;
  esac
done

if [[ "$provider_mode" != "auto" && "$provider_mode" != "deepseek" && "$provider_mode" != "deepseek-codex" && "$provider_mode" != "chatgpt" ]]; then
  echo "Provider mode must be auto, deepseek, deepseek-codex, or chatgpt." >&2
  exit 2
fi

script_directory="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repository_root="$(cd "$script_directory/.." && pwd)"
profile="${DSH_PROFILE:-web}"
dsh_home="${DSH_HOME:-$HOME/.dsh}"
profile_directory="$dsh_home/profiles/$profile"
legacy_package="dsh-llm-codex-chatgpt-local"

node "$script_directory/check-node-version.mjs"
if ! command -v dsh >/dev/null 2>&1; then
  echo "DeepSeek Harness is not installed. Run $repository_root/scripts/install-dsh.sh first." >&2
  exit 1
fi

qualified_dsh_version="$(node -p "require('$repository_root/plugins/dsh-vibeify/package.json').peerDependencies['@deepseek-ai/dsh-agent']")"
if [[ "$(dsh --version)" != "$qualified_dsh_version" ]]; then
  echo "This Vibeify bundle requires the qualified DSH $qualified_dsh_version runtime. Run scripts/install-dsh.sh --replace first." >&2
  exit 2
fi

codex_authenticated=false
if command -v codex >/dev/null 2>&1; then
  login_status="$(codex login status 2>&1 || true)"
  if [[ "$login_status" == *"Logged in using ChatGPT"* ]]; then
    codex_authenticated=true
  fi
fi

if [[ "$provider_mode" == "auto" ]]; then
  existing_mode="$(node -e 'const fs=require("node:fs");try{const p=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));if(p.dependencies?.["dsh-vibeify-deepseek"])process.stdout.write("deepseek-codex");else if(p.dependencies?.["dsh-vibeify"])process.stdout.write("chatgpt");else if(p.dependencies?.["dsh-vibeify-experience"])process.stdout.write("deepseek")}catch{}' "$profile_directory/package.json")"
  if [[ -n "$existing_mode" ]]; then provider_mode="$existing_mode";
  elif [[ "$codex_authenticated" == true ]]; then provider_mode="chatgpt"; else provider_mode="deepseek"; fi
fi
if [[ ( "$provider_mode" == "chatgpt" || "$provider_mode" == "deepseek-codex" ) && "$codex_authenticated" != true ]]; then
  echo "ChatGPT mode needs Codex signed in with ChatGPT. Run 'codex login' or choose '--provider deepseek'." >&2
  exit 1
fi

if [[ "$provider_mode" == "chatgpt" ]]; then
  plugin_name="dsh-vibeify"
  opposite_plugin="dsh-vibeify-experience"
else
  plugin_name="dsh-vibeify-experience"
  opposite_plugin="dsh-vibeify"
fi
plugin_directory="$repository_root/plugins/$plugin_name"
visual_plugin_name="dsh-visuals"
visual_plugin_directory="$repository_root/plugins/$visual_plugin_name"
social_plugin_name="dsh-social-desk"
social_plugin_directory="$repository_root/plugins/$social_plugin_name"

for required_plugin_directory in "$plugin_directory" "$visual_plugin_directory" "$social_plugin_directory"; do
  if [[ ! -f "$required_plugin_directory/package.json" ]]; then
    echo "The $(basename "$required_plugin_directory") package is missing from this Vibeify checkout." >&2
    exit 1
  fi
done

runtime_anchor="${DSH_RUNTIME_ANCHOR:-$(npm root --global)/@deepseek-ai/dsh/package.json}"
node "$script_directory/align-profile-versions.mjs" "$profile_directory/package.json" "$runtime_anchor"

if [[ "$provider_mode" != "deepseek-codex" ]] && node -e 'const p=require(process.argv[1]);process.exit(p.dependencies?.["dsh-vibeify-deepseek"]?0:1)' "$profile_directory/package.json"; then
  node "$script_directory/configure-deepseek-lead.mjs" --restore "$profile_directory" "$runtime_anchor" "$provider_mode"
  dsh plugin --profile "$profile" remove --workspace-root "dsh-vibeify-deepseek"
fi

if [[ -f "$profile_directory/package.json" ]] && grep -q "\"$legacy_package\"" "$profile_directory/package.json"; then
  echo "Migrating the older local Vibeify bridge..."
  dsh plugin --profile "$profile" remove --workspace-root "$legacy_package"
  node "$script_directory/migrate-profile.mjs" "$profile_directory"
fi

# Only one Vibeify package may own the client surface. Removing the opposite
# mode is a profile change; an already-running DSH process keeps its loaded code
# until the user explicitly restarts it.
if [[ -f "$profile_directory/package.json" ]] && grep -q "\"$opposite_plugin\"" "$profile_directory/package.json"; then
  echo "Switching Vibeify provider mode to $provider_mode..."
  dsh plugin --profile "$profile" remove --workspace-root "$opposite_plugin"
fi

pack_directory="$(mktemp -d -t dsh-vibeify-pack.XXXXXX)"
config_dump="$(mktemp -t dsh-vibeify-config.XXXXXX)"
trap 'rm -rf "$pack_directory"; rm -f "$config_dump"' EXIT

# Install an immutable, content-addressed tarball. This prevents a source edit
# from changing files underneath a live DSH process.
package_specs=()
prepare_immutable_plugin() {
  local package_name="$1"
  local package_directory="$2"
  local package_cache="$dsh_home/package-cache/$package_name"
  local packed_name packed_archive archive_hash package_version snapshot_archive
  mkdir -p "$package_cache"
  packed_name="$(npm pack "$package_directory" --silent --pack-destination "$pack_directory")"
  packed_archive="$pack_directory/$packed_name"
  archive_hash="$(shasum -a 256 "$packed_archive" | awk '{print $1}')"
  package_version="$(node -p "require('$package_directory/package.json').version")"
  snapshot_archive="$package_cache/${package_name}-${package_version}-${archive_hash:0:16}.tgz"
  if [[ ! -f "$snapshot_archive" ]]; then
    cp "$packed_archive" "$snapshot_archive"
  fi
  node "$script_directory/validate-package-archive.mjs" "$snapshot_archive"
  package_specs+=("file:$snapshot_archive")
}

prepare_immutable_plugin "$plugin_name" "$plugin_directory"
prepare_immutable_plugin "$visual_plugin_name" "$visual_plugin_directory"
prepare_immutable_plugin "$social_plugin_name" "$social_plugin_directory"
if [[ "$provider_mode" == "deepseek-codex" ]]; then
  # A fresh profile must exist before setting its package-local worker pin.
  if [[ ! -f "$profile_directory/package.json" ]]; then dsh plugin --profile "$profile" install; fi
  node "$script_directory/configure-deepseek-lead.mjs" "$profile_directory" "$runtime_anchor"
fi

if [[ "$provider_mode" == "deepseek-codex" ]] || { [[ -f "$profile_directory/package.json" ]] && node -e '
  const p=require(process.argv[1]);
  process.exit(p.dependencies?.["@deepseek-ai/dsh-subagent-codex"] ? 0 : 1);
' "$profile_directory/package.json"; }; then
  package_specs+=("@deepseek-ai/dsh-subagent-codex@$qualified_dsh_version")
fi
if [[ "$provider_mode" == "deepseek-codex" ]]; then
  prepare_immutable_plugin "dsh-vibeify-deepseek" "$repository_root/plugins/dsh-vibeify-deepseek"
fi
# Replace all owned archives in one package-manager operation. The new DSH
# runtime correctly rejects old incompatible archives during an incremental add.
echo "Installing Vibeify bundles into DSH profile '$profile'..."
dsh plugin --profile "$profile" add --workspace-root "${package_specs[@]}"
node "$script_directory/align-profile-versions.mjs" "$profile_directory/package.json" "$runtime_anchor"
dsh plugin --profile "$profile" install
node "$script_directory/check-profile-runtime.mjs" "$profile_directory/package.json" "$runtime_anchor"
dsh --profile "$profile" --dump-config >"$config_dump"

if [[ "$provider_mode" == "chatgpt" ]] && ! grep -q "provider: codex-chatgpt" "$config_dump"; then
  echo "Vibeify was installed but Codex is not the composed default provider." >&2
  exit 1
fi
if [[ "$provider_mode" != "chatgpt" ]] && grep -q "provider: codex-chatgpt" "$config_dump"; then
  echo "DeepSeek mode was requested but the Codex provider still owns the composed profile." >&2
  exit 1
fi
if [[ "$provider_mode" != "chatgpt" ]] && ! node -e '
  const p=require(process.argv[1]);
  const n=process.argv[2];
  if (!p.dependencies?.[n] || !p.dsh?.profile?.bundles?.includes(n)) process.exit(1);
' "$profile_directory/package.json" "$plugin_name"; then
  echo "The provider-neutral Vibeify package is not active in the DSH profile." >&2
  exit 1
fi
if ! node -e '
  const p=require(process.argv[1]);
  const n=process.argv[2];
  if (!p.dependencies?.[n] || !p.dsh?.profile?.bundles?.includes(n)) process.exit(1);
' "$profile_directory/package.json" "$visual_plugin_name"; then
  echo "The optional DSH Visuals image-source package is not active in the DSH profile." >&2
  exit 1
fi
if ! node -e '
  const p=require(process.argv[1]);
  const n=process.argv[2];
  if (!p.dependencies?.[n] || !p.dsh?.profile?.bundles?.includes(n)) process.exit(1);
' "$profile_directory/package.json" "$social_plugin_name"; then
  echo "Vibe Social Desk is not active in the DSH profile." >&2
  exit 1
fi

printf 'Vibeify mode: %s\n' "$provider_mode"
if [[ "$provider_mode" == "deepseek-codex" ]]; then
  echo "DeepSeek V4.1 Flash 1214 leads; GPT-6.3 Astra is available for bounded support through your ChatGPT login."
elif [[ "$provider_mode" == "deepseek" ]]; then
  echo "Open Settings → Models after launch to connect a DeepSeek account. Installation itself needs no account."
else
  echo "Codex will lead. A DeepSeek key remains optional and can add lower-cost worker routes."
fi
echo "Wikimedia Commons and Openverse image search are ready. Add optional Pexels and Pixabay keys under Settings → Images."
echo "Manual link sharing is ready. Copy a link or open a sharing composer; you make the final post. No social account setup or schedule is required."

if lsof -nP -iTCP:"${DSH_PORT:-3080}" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Vibeify is staged. A running DSH process still uses its previously loaded code."
  echo "Finish active tasks before activation. This installer does not restart DSH."
else
  echo "Vibeify is installed. Start it with: dsh --profile $profile"
fi
