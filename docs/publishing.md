# Publishing

Release files are built by `.github/workflows/release.yml` when a `v*` tag is pushed.

## GitHub Releases
Windows installer (`.exe`, `.msi`), Android `.apk`, and an unsigned iOS `.ipa`.
The IPA is for sideloading only (AltStore, SideStore, TrollStore, or re-signing with your own
Apple ID). It is not distributed through the App Store.

## Microsoft Store
The Store accepts an MSIX package and signs it itself, so no code-signing certificate is
needed. (Submitting the `.exe`/`.msi` instead requires a certificate from a trusted authority.)

1. Register a developer account in Partner Center (individual accounts are free).
2. Reserve the app name. The "Product identity" page then shows three values: package identity
   name, publisher (`CN=…`) and publisher display name.
3. Build and pack:
   ```
   npm run tauri build
   powershell -File tools/msix.ps1 -IdentityName "<name>" -Publisher "CN=<id>" -PublisherDisplayName "<display name>"
   ```
4. Upload `src-tauri/target/release/bundle/Boardlink_<version>_x64.msix`.
5. The package uses the `runFullTrust` capability (every packaged desktop app does); Partner
   Center asks why. Answer: it is a standard Win32 desktop app that talks to chessboards over
   Bluetooth and USB serial.
6. Fill in the listing (screenshots are in `docs/screenshots/desktop`), age rating, and the
   privacy policy URL: `https://github.com/bleper2005/Boardlink/blob/main/PRIVACY.md`.

## Samsung Galaxy Store
1. Register at seller.samsungapps.com (free; a commercial seller status is only needed for
   paid apps).
2. Upload the signed release APK. The signing key must stay the same for every update, so
   keep the keystore backed up; CI reads it from repository secrets
   (`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`).
3. Bluetooth permissions need a short justification in the listing.
4. Phone screenshots are in `fastlane/metadata/android/en-US/images/phoneScreenshots`.

## F-Droid
F-Droid builds every app from source on its own servers and signs the APK itself.

Two routes:

**IzzyOnDroid (start here).** A well-known F-Droid-compatible repository that most F-Droid
users already have enabled. It takes the signed APK straight from GitHub Releases, so there is
no build recipe to maintain. Requirements: open source, APK under 30 MB, no trackers; Boardlink
meets all three. Request inclusion at https://gitlab.com/IzzyOnDroid/repo/-/issues with the
repository URL.

**The main F-Droid repository.** Harder, because nothing prebuilt may be shipped:
1. The repository must be public with tagged releases; metadata lives in
   `fastlane/metadata/android/`.
2. A merge request against gitlab.com/fdroid/fdroiddata adds
   `metadata/io.github.bleper2005.boardlink.yml` with a build recipe (Rust + Node + Tauri
   Android build).
3. The bundled Stockfish is a prebuilt WebAssembly file. F-Droid will want it compiled from
   source inside the recipe (Emscripten), or fetched as a source build step. That is the main
   piece of work for this route.
4. Connecting to chess.com is a "non-free network service" anti-feature that F-Droid labels.
