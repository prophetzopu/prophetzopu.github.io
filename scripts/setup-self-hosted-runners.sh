#!/usr/bin/env bash
set -euo pipefail

# Prompts for GITHUB_RUNNER_PAT (never saved to disk), then interactively
# configures per-repo GitHub Actions self-hosted runners under ~/actions-runners/<repo>.

OWNER="prophetzopu"
SITE_REPO="prophetzopu/prophetzopu.github.io"
RUNNER_VERSION="2.321.0"
RUNNER_TAR="actions-runner-linux-x64-${RUNNER_VERSION}.tar.gz"
RUNNER_URL="https://github.com/actions/runner/releases/download/v${RUNNER_VERSION}/${RUNNER_TAR}"
BASE_DIR="${HOME}/actions-runners"
CACHE_DIR="${BASE_DIR}/.cache"

RUNNER_PAT=""
cleanup() {
  unset RUNNER_PAT
}
trap cleanup EXIT

read -r -s -p "Enter GITHUB_RUNNER_PAT (input hidden): " RUNNER_PAT
echo ""

if [[ -z "${RUNNER_PAT}" ]]; then
  echo "Error: No token provided. Aborting." >&2
  exit 1
fi

echo "Fetching active (non-archived) repositories for ${OWNER}..."
mapfile -t REPOS < <(
  GH_TOKEN="${RUNNER_PAT}" gh repo list "${OWNER}" --no-archived --limit 200 --json nameWithOwner --jq '.[].nameWithOwner' |
    grep -v "^${SITE_REPO}$" || true
)

if [[ ${#REPOS[@]} -eq 0 ]]; then
  echo "No matching repositories found."
  exit 0
fi

mkdir -p "${CACHE_DIR}"
if [[ ! -f "${CACHE_DIR}/${RUNNER_TAR}" ]]; then
  echo "Downloading GitHub Actions runner v${RUNNER_VERSION}..."
  curl -fsSL -o "${CACHE_DIR}/${RUNNER_TAR}" "${RUNNER_URL}"
fi

LAST_CHOICE="N"
CONFIGURED_DIRS=()

for repo in "${REPOS[@]}"; do
  if [[ "${LAST_CHOICE}" == "Y" ]]; then
    hint="Y/n"
  else
    hint="y/N"
  fi

  read -r -p "Set up self-hosted runner for ${repo}? (${hint}): " answer
  answer="${answer:-${LAST_CHOICE}}"

  if [[ "${answer}" =~ ^[Yy]([Ee][Ss])?$ ]]; then
    LAST_CHOICE="Y"
    repo_name="${repo#*/}"
    runner_dir="${BASE_DIR}/${repo_name}"

    if [[ -f "${runner_dir}/.runner" ]]; then
      echo "Runner already configured in ${runner_dir}; skipping."
      continue
    fi

    echo "Configuring runner for ${repo} in ${runner_dir}..."
    mkdir -p "${runner_dir}"
    tar xzf "${CACHE_DIR}/${RUNNER_TAR}" -C "${runner_dir}"

    reg_token="$(GH_TOKEN="${RUNNER_PAT}" gh api -X POST "repos/${repo}/actions/runners/registration-token" --jq .token)"
    (
      cd "${runner_dir}"
      ./config.sh --unattended \
        --url "https://github.com/${repo}" \
        --token "${reg_token}" \
        --name "$(hostname)-${repo_name}"
    )
    CONFIGURED_DIRS+=("${runner_dir}")
  else
    LAST_CHOICE="N"
    echo "Skipped ${repo}."
  fi
done

if [[ ${#CONFIGURED_DIRS[@]} -gt 0 ]]; then
  echo ""
  echo "Configured runners:"
  for d in "${CONFIGURED_DIRS[@]}"; do
    echo "  - ${d}"
  done
  echo ""
  echo "To run one interactively:  cd <dir> && ./run.sh"
  echo "To install as a service:   cd <dir> && sudo ./svc.sh install && sudo ./svc.sh start"
fi
