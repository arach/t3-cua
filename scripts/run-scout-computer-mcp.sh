#!/bin/bash
# Launch Scout's MCP server with only the computer-use (scua_*) tools, for T3 Code.
set -euo pipefail

export OPENSCOUT_MCP_PROFILE="${OPENSCOUT_MCP_PROFILE:-computer}"
if [[ -z "${OPENSCOUT_SETUP_CWD:-}" ]]; then
  export OPENSCOUT_SETUP_CWD="${PWD:-${HOME:-/}}"
fi

scout_cmd=()
if [[ -n "${OPENSCOUT_MCP_BIN:-}" ]]; then
  scout_cmd=("${OPENSCOUT_MCP_BIN}")
elif command -v scout >/dev/null 2>&1; then
  scout_cmd=(scout)
elif command -v bunx >/dev/null 2>&1; then
  scout_cmd=(bunx @openscout/scout)
elif command -v bun >/dev/null 2>&1; then
  scout_cmd=(bun x @openscout/scout)
else
  cat >&2 <<'EOF'
Scout computer use could not start: neither `scout` nor Bun was found on PATH.

  bun add -g @openscout/scout
  scout setup

Then start a new T3 Code thread.
EOF
  exit 1
fi

# Scout releases before the computer profile reject it. Fall back to the
# default profile, which also carries every scua_* tool.
if [[ "${OPENSCOUT_MCP_PROFILE}" == "computer" ]] \
  && ! env -u OPENSCOUT_MCP_PROFILE "${scout_cmd[@]}" mcp --help 2>/dev/null | grep -q "profile computer"; then
  echo "t3-scout: this Scout has no computer profile yet; serving the default tools. Update Scout for the computer-only list." >&2
  export OPENSCOUT_MCP_PROFILE=default
fi

exec "${scout_cmd[@]}" mcp "$@"
