ANDROID_DIR := ui/mobile/android
OUTPUTS := $(abspath $(ANDROID_DIR))/app/build/outputs
AAB := $(OUTPUTS)/bundle/release/app-release.aab
APK := $(OUTPUTS)/apk/release/app-release.apk

.PHONY: aab apk keystore check-keystore

# Builds the file that Google Play takes for new apps.
aab: check-keystore
	cd $(ANDROID_DIR) && ./gradlew bundleRelease
	@echo "Upload this file to Google Play:"
	@echo "$(AAB)"

# Builds a file that can be installed on a phone directly, without the store.
apk: check-keystore
	cd $(ANDROID_DIR) && ./gradlew assembleRelease
	@echo "Install this file on a phone:"
	@echo "$(APK)"

# Creates the key that signs the app. Needed once.
keystore:
	bash ui/mobile/scripts/create-android-keystore.sh

# Stops early, since Google Play refuses files that the debug key signed.
check-keystore:
	@test -f $(ANDROID_DIR)/keystore.properties || \
		{ echo "There is no signing key yet. Run: make keystore"; exit 1; }
