#!/usr/bin/env bash
set -euo pipefail

# DIY Florest — Reproducible Native Android APK Builder (uses Android SDK build-tools directly)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="$SDK/build-tools/35.0.0"
PLATFORM_JAR="$SDK/platforms/android-35/android.jar"
OUT_DIR="$SCRIPT_DIR/build"
APK_OUT="${1:-$OUT_DIR/DIY-Florest.apk}"
KEYSTORE="${ANDROID_KEYSTORE_PATH:-$HOME/.android/diy-florest-debug.jks}"
KEY_PASS="${ANDROID_KEY_PASS:-diyflorest123}"

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR/gen" "$OUT_DIR/obj" "$OUT_DIR/dex" "$OUT_DIR/res_zip"

echo "1/6 Compiling Android resources (aapt2)..."
"$BUILD_TOOLS/aapt2" compile --dir "$SCRIPT_DIR/res" -o "$OUT_DIR/res_zip/compiled.zip"

echo "2/6 Linking resources & assets (aapt2)..."
"$BUILD_TOOLS/aapt2" link \
  -I "$PLATFORM_JAR" \
  --manifest "$SCRIPT_DIR/AndroidManifest.xml" \
  --java "$OUT_DIR/gen" \
  -A "$SCRIPT_DIR/assets" \
  -o "$OUT_DIR/unsigned.apk" \
  "$OUT_DIR/res_zip/compiled.zip" \
  --auto-add-overlay

echo "3/6 Compiling Java sources (javac)..."
javac -source 11 -target 11 \
  -classpath "$PLATFORM_JAR" \
  -d "$OUT_DIR/obj" \
  "$OUT_DIR/gen/com/diyflorest/app/R.java" \
  "$SCRIPT_DIR/src/com/diyflorest/app/MainActivity.java"

echo "4/6 Converting bytecode to DEX (d8)..."
"$BUILD_TOOLS/d8" \
  --lib "$PLATFORM_JAR" \
  --min-api 24 \
  --output "$OUT_DIR/dex" \
  $(find "$OUT_DIR/obj" -name '*.class')

echo "5/6 Packing DEX into APK & zipaligning..."
cp "$OUT_DIR/unsigned.apk" "$OUT_DIR/with_dex.apk"
(cd "$OUT_DIR/dex" && zip -u "$OUT_DIR/with_dex.apk" classes.dex >/dev/null)
"$BUILD_TOOLS/zipalign" -f -p 4 "$OUT_DIR/with_dex.apk" "$OUT_DIR/aligned.apk"

echo "6/6 Signing APK (apksigner v1/v2/v3)..."
if [ ! -f "$KEYSTORE" ]; then
  mkdir -p "$(dirname "$KEYSTORE")"
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass "$KEY_PASS" \
    -keypass "$KEY_PASS" \
    -alias diyflorest \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=DIY Florest, O=DIY Florest Studio, C=IN" >/dev/null 2>&1
fi

"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass "pass:$KEY_PASS" \
  --key-pass "pass:$KEY_PASS" \
  --ks-key-alias diyflorest \
  --out "$APK_OUT" \
  "$OUT_DIR/aligned.apk"

echo "Verifying APK signature..."
"$BUILD_TOOLS/apksigner" verify --verbose "$APK_OUT" | head -n 10
ls -lh "$APK_OUT"
