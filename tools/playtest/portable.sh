#!/bin/bash
# Run the single file in brand new browser profiles. No network, no existing saves.
set -eu
tests="$(cd "$(dirname "$0")" && pwd)"
export PACK="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
test -s "$PACK"
results="$(mktemp -d "${TMPDIR:-/tmp}/encore-pack.XXXXXXXX")"
printf 'Outputs %s\n' "$results"
cd "$results"
test_one(){
  local file="$1"
  shift
  printf '%s  %s\n' "$(date -u +%T)" "$file"
  node "$tests/$file.cjs" "$@" >"$file.log" 2>&1 || { tail -15 "$file.log";exit 1; }
  tail -1 "$file.log"
}
test_one offline "$PACK"
test_one webkit "$PACK"
test_one arenas "$PACK"
test_one bell
test_one press producer
test_one duet
test_one finale portable
printf 'All offline checks passed\n'
