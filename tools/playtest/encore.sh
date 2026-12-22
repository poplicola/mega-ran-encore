#!/bin/bash
# Run from a clean profile with an existing local server. No user saves are read.
set -eu
tests="$(cd "$(dirname "$0")" && pwd)"
export PORT="${PORT:-8173}"
results="$(mktemp -d "${TMPDIR:-/tmp}/encore-extras.XXXXXXXX")"
printf 'Outputs %s\n' "$results"
cd "$results"
run_check() {
  printf '%s  %s\n' "$(date -u +%T)" "$1"
  local name="$1"
  shift
  local file="$1"; shift; node "$tests/$file" "$@" >"$name.log" 2>&1 || { tail -12 "$name.log";exit 1; }
  tail -1 "$name.log"
}
URL="http://127.0.0.1:$PORT/" run_check library library.cjs
for t in key-edges bell needle samples studio books beat-check room; do run_check "$t" "$t.cjs"; done
run_check rhymer rhymes.cjs keyboard
TOUCH=1 run_check touch rhymes.cjs touch
run_check train train.cjs main
GHOST=1 USE_SAVE=main EXPRESS=1 run_check express train.cjs fast
run_check mixtape side-b.cjs mix
run_check night side-b.cjs night
run_check duet duet.cjs
printf 'All Encore checks passed\n'
