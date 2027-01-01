#!/usr/bin/env bash
# AVD animation scales reset to 0 on every restart (a testing-image default). Run this after
# each emulator start if transitions look instant instead of animated (real devices default to 1).
set -euo pipefail

adb shell settings put global animator_duration_scale 1
adb shell settings put global transition_animation_scale 1
adb shell settings put global window_animation_scale 1
