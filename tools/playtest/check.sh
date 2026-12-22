#!/bin/bash
# Run from anywhere with the development server already listening.
set -eu
tests="$(cd "$(dirname "$0")" && pwd)"
export PORT="${PORT:-8173}" URL="http://127.0.0.1:${PORT:-8173}/" QUIET=1
results="$(mktemp -d "${TMPDIR:-/tmp}/encore.XXXXXXXX")"
printf 'Playtest files in %s\n' "$results"
cd "$results"
mkdir -p feel-boss
for test in routes controls rhythm platforms audio rush; do
  printf 'Running %s\n' "$test"
  node "$tests/$test.cjs" > "$test.log" 2>&1 || { tail -15 "$test.log"; exit 1; }
  tail -1 "$test.log"
done
for stage in SmokeMan MirrorMan LaserMan ShadowArena; do
  printf 'Playing %s\n' "$stage"
  node "$tests/clear.cjs" "$stage" > "$stage.log" 2>&1 || { tail -10 "$stage.log"; exit 1; }
  tail -2 "$stage.log"
done
