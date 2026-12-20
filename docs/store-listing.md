# Store listing text

No store submission is planned; this text is kept for the GitHub page and for anyone publishing
their own build. Long description: `fastlane/metadata/android/en-US/full_description.txt`.

| Field | Text |
| --- | --- |
| Name | Boardlink |
| Short description | Play chess sites and Stockfish on your electronic chessboard |
| Category | Games → Board (Microsoft: Games → Card & board) |
| Price | Free |
| Age rating | Everyone. No user-generated content inside the app; chess sites opened in it have their own chat and rules. |
| Privacy policy | https://github.com/bleper2005/Boardlink/blob/main/PRIVACY.md |
| Website / support | https://github.com/bleper2005/Boardlink |
| Keywords | chess, chessboard, e-board, Chessnut, DGT, Millennium, Lichess, Stockfish, Bluetooth |

## Permission questions the stores ask

**Bluetooth (Android: BLUETOOTH_SCAN, BLUETOOTH_CONNECT; Windows: bluetooth)**
Used only to find and talk to the user's electronic chessboard. No location is derived from
scans and nothing is sent anywhere.

**Location (Android 11 and older only)**
Those Android versions require the location permission for any Bluetooth scan. Boardlink does
not read the device's location.

**Internet**
Chess.com and Lichess, when the user chooses to play there. Engine games, puzzles and
over-the-board recording work offline.

**runFullTrust (Microsoft Store)**
Boardlink is a standard Win32 desktop application (Tauri/WebView2) that talks to chessboards
over Bluetooth LE and USB serial ports.

## Screenshots

- Desktop (1920×1200): `docs/screenshots/desktop`
- Phone (1080×2280): `fastlane/metadata/android/en-US/images/phoneScreenshots`

Regenerate them after UI changes; they are taken from the real app with the virtual board.
