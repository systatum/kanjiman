#!/usr/bin/env bash
# Turns the animations of an emulator on, since it resets them to 0 on every start.
set -euo pipefail

adb shell settings put global animator_duration_scale 1
adb shell settings put global transition_animation_scale 1
adb shell settings put global window_animation_scale 1
