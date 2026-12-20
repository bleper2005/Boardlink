# Publishing

Boardlink is distributed through GitHub Releases. It is not in any app store, but several
package managers point at the release files (see "Package managers" below).

Release files are built by `.github/workflows/release.yml` when a `v*` tag is pushed.

## GitHub Releases
Windows installer (`.exe`, `.msi`), Android `.apk`, and an unsigned iOS `.ipa`.
The IPA is for sideloading only (AltStore, SideStore, TrollStore, or re-signing with your own
Apple ID). It is not distributed through the App Store.

## Package managers
After a release is published, run `node tools/channels.mjs <version>`. It reads the file
names and checksums from the release and writes:

- `altstore.json` (repository root): the AltStore / SideStore source. Commit it; the link
  people add is its raw URL on `main`.
- `packaging/scoop/boardlink.json`: copy to `bucket/` in `bleper2005/scoop-bucket`.
- `packaging/homebrew/boardlink.rb`: copy to `Casks/` in `bleper2005/homebrew-tap`.
- `packaging/winget/<version>/`: open a pull request on `microsoft/winget-pkgs` under
  `manifests/b/bleper2005/Boardlink/<version>/` (check first with
  `winget validate --manifest packaging/winget/<version>`).
- `packaging/aur/PKGBUILD`: for an Arch User Repository package `boardlink-bin`. Not
  submitted; it needs an AUR account.

Obtainium needs nothing: it reads GitHub Releases directly.

## Microsoft Store
Not planned: registration requires uploading a government ID. Windows users install from
GitHub Releases. The steps below and `tools/msix.ps1` are kept for anyone who wants to publish
a build of their own.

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
Not planned. The steps are kept for anyone who wants to publish a build of their own.

1. Register at seller.samsungapps.com (no fee) and request commercial seller status, which
   Samsung requires before any app, free or paid, can be registered.
2. Upload the signed release APK. The signing key must stay the same for every update, so
   keep the keystore backed up; CI reads it from repository secrets
   (`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`).
3. Bluetooth permissions need a short justification in the listing.
4. Phone screenshots are in `fastlane/metadata/android/en-US/images/phoneScreenshots`.

## F-Droid
Not planned. Android users who avoid app stores can install the signed APK from GitHub
Releases.
