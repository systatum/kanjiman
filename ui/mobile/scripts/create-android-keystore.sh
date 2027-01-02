#!/usr/bin/env bash
# Creates the key that signs the app for Google Play, with a random password. Every update
# needs the same key, so the script never replaces one that exists.
set -euo pipefail

cd "$(dirname "$0")/../android"
if [ -e kanjiman.keystore ] || [ -e keystore.properties ]; then
  echo "The signing key exists already: $PWD/kanjiman.keystore"
  exit 1
fi

umask 077
KEY_PASSWORD="$(openssl rand -hex 24)"
export KEY_PASSWORD
keytool -genkeypair -keystore kanjiman.keystore -storetype PKCS12 -alias kanjiman \
  -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Kanjiman, O=Systatum" \
  -storepass:env KEY_PASSWORD -keypass:env KEY_PASSWORD
cat > keystore.properties <<EOF
storeFile=kanjiman.keystore
storePassword=$KEY_PASSWORD
keyAlias=kanjiman
keyPassword=$KEY_PASSWORD
EOF

echo "Created the signing key. Keep a copy of both files in a safe place:"
echo "  $PWD/kanjiman.keystore"
echo "  $PWD/keystore.properties"
