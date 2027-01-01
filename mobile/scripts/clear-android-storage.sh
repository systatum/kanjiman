#!/usr/bin/env bash
# Removes our stale build (safe — next install replaces it) and unrelated preloaded
# bloat apps (Maps, Photos, YouTube, …) that eat AVD disk and cause INSTALL_FAILED_INSUFFICIENT_STORAGE.
# Keeps Play Store, Play Services, Gboard, WebView, and com.bilquran.app (not ours).
set -euo pipefail

BLOAT_PACKAGES=(
  host.exp.exponent
  com.google.android.googlequicksearchbox
  com.google.android.apps.maps
  com.google.android.apps.youtube.music
  com.google.android.youtube
  com.google.android.apps.photos
  com.google.android.apps.docs
  com.google.android.calendar
  com.google.android.apps.restore
  com.google.android.apps.messaging
  com.google.android.dialer
  com.google.android.gm
)

echo "Before:"
adb shell df /data

adb uninstall com.systatum.kanjiman >/dev/null 2>&1 || true
adb uninstall com.systatum.kanjiman.test >/dev/null 2>&1 || true

for pkg in "${BLOAT_PACKAGES[@]}"; do
  adb uninstall "$pkg" >/dev/null 2>&1 || true
done

echo "After:"
adb shell df /data
