#!/bin/bash
# Keep the same offline profile across four fresh Chrome launches.
set -eu
tests="$(cd "$(dirname "$0")" && pwd)"
export CAMPAIGN_PACK="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
test -s "$CAMPAIGN_PACK"
results="$(mktemp -d "${TMPDIR:-/tmp}/encore-campaign.XXXXXXXX")"
printf 'Campaign files in %s\n' "$results"
cd "$results"
n=0
for stage in ShadowArena SmokeMan MirrorMan LaserMan; do
  n=$((n+1))
  QUIET=1 node "$tests/clear.cjs" "$stage" "$n" >"$stage.log" 2>&1 || { tail -12 "$stage.log";exit 1; }
  grep -E '^(REWARD|Ghost)' "$stage.log"
done
