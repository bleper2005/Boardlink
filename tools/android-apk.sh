#!/usr/bin/env bash
# Builds the arm64 release APK without the symbolic link that `tauri android build` creates
# (needed on exFAT drives, harmless elsewhere). Requires JAVA_HOME, ANDROID_HOME, NDK_HOME.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
cargo tauri android build --apk --target aarch64 || true   # compiles Rust; may fail at the link step
lib=src-tauri/target/aarch64-linux-android/release/libboardlink_lib.so
[ -f "$lib" ] || { echo "Rust build failed"; exit 1; }
jni=src-tauri/gen/android/app/src/main/jniLibs/arm64-v8a
mkdir -p "$jni"
cp "$lib" "$jni/"
cd src-tauri/gen/android
./gradlew assembleArm64Release -x rustBuildArm64Release
find app/build/outputs -name "*.apk"
