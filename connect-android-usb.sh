#!/usr/bin/env sh
set -eu
adb get-state
adb reverse tcp:8084 tcp:8084
adb shell am start -a android.intent.action.VIEW -d http://localhost:8084
