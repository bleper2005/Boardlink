# Publishing

Release files are built by `.github/workflows/release.yml` when a `v*` tag is pushed.

## GitHub Releases
Windows installer (`.exe`, `.msi`), Android `.apk`, and an unsigned iOS `.ipa`.
The IPA is for sideloading only (AltStore, SideStore, TrollStore, or re-signing with your own
Apple ID). It is not distributed through the App Store.

## Microsoft Store
1. Register a developer account in Partner Center (individual accounts are free).
2. Reserve the app name; Partner Center gives the package identity (name, publisher).
3. Either submit the `.exe`/`.msi` installer as a Win32 app (needs a public HTTPS download URL,
   e.g. the GitHub release asset, and silent install: NSIS `/S`), or package as MSIX.
4. Fill in listing, age rating, privacy policy URL (see `PRIVACY.md`).

## Samsung Galaxy Store
1. Register at seller.samsungapps.com (free; a commercial seller status is only needed for
   paid apps).
2. Upload the signed release APK. The signing key must stay the same for every update, so
   keep the keystore backed up; CI reads it from repository secrets
   (`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`).
3. Bluetooth permissions need a short justification in the listing.

## F-Droid
F-Droid builds from source on its own servers and signs the APK itself.
1. The repository must be public with tagged releases; metadata lives in
   `fastlane/metadata/android/`.
2. Open a merge request against gitlab.com/fdroid/fdroiddata adding
   `metadata/<application id>.yml` with a build recipe (Rust + Node + Tauri Android build).
3. Everything bundled must be free software. Stockfish (GPL-3), chess.js (BSD-2), the piece
   set (GPL-2+) and all Rust crates qualify; no Google Play Services or trackers are used.
   Connecting to chess.com is a "non-free network service" anti-feature that F-Droid will label.
