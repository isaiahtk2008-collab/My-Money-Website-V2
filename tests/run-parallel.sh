#!/usr/bin/env bash
# Runs the test files side by side instead of one after another. Nothing is skipped.
#   tests/run-parallel.sh node [jobs]   every tests/*.test.mjs
#   tests/run-parallel.sh ui [jobs]     every tests/ui-finder*.py (needs playwright + chromium)
# Each file gets its own seed server on a free port, so the files cannot clash. A failing file prints its output.
set -u
kind="${1:-node}"; jobs="${2:-4}"; cd "$(dirname "$0")/.."
run_one() {
  f="$1"; kind="$2"
  if [ "$kind" = node ]; then out=$(timeout 240 node "$f" 2>&1); rc=$?; else out=$(timeout 240 python3 "$f" 2>&1); rc=$?; fi
  if [ $rc -ne 0 ] || { [ "$kind" = ui ] && echo "$out" | grep -q '^FAIL'; }; then echo "== FAILED $f"; echo "$out" | tail -25; exit 1; fi
  echo "ok $f"
}
export -f run_one
if [ "$kind" = node ]; then files=$(ls tests/*.test.mjs); else files=$(ls tests/ui-finder*.py | sort); fi
echo "$files" | xargs -P "$jobs" -I{} bash -c 'run_one {} '"$kind"
