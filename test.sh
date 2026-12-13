#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
node tests/core.test.cjs
node tests/worker.test.cjs
node tests/campus.test.cjs
node tests/ui-state.test.cjs
INTELLINAV_TEST_CAMPUS=1 node tests/ui-state.test.cjs
python3 tests/server_test.py
