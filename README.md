# Boardlink

Free, open-source companion app for electronic chessboards. Connect your board over
Bluetooth and play on chess sites or against the built-in engine, moving real pieces.

Status: 1.0. Chessnut boards are the main target. The protocol is cross-checked against three
independent sources, one of them tested on a Chessnut Go, but the author's own board had not
arrived at release time, so please report how it goes (Board page → Copy diagnostics).

![Play screen](docs/screenshots/desktop/1-play.png)

## What it does

- **Chess.com** – opens the real chess.com site in the app window (a normal, full web view, so
  sign-in, text boxes and every page work as in a browser). A small bridge relays your moves
  from the board and lights up the opponent's moves.
- **Lichess** – sign in with OAuth and play rapid/classical pairings, AI games or friend
  challenges through the official Board API.
- **Play the computer** – Stockfish, Lozza or tomitankChess run on the device, offline, six
  strength levels each.
- **Puzzles** – Lichess puzzles on your real board, with a rating that follows your results.
- **Analysis** – set up any position on the board, see the engine's evaluation, play it out.
- **Over the board** – record a two-player game, with clocks if you like. Finished games are
  kept in a library with replay, PGN import and export.
- **Virtual board** – an on-screen stand-in for a real board, for trying the app and for
  developing without hardware.
- Board lights guide you: squares that differ from the game position light up, so you always
  see which piece to move for your opponent. Optional spoken moves.

## Boards

| Board | Connection | State |
| --- | --- | --- |
| Chessnut Air, Air+, Pro, Go | Bluetooth LE, USB cable (Windows, Linux, macOS) | Matches three independent sources, one tested on a Go; not yet confirmed on hardware by the author |
| Chessnut Move | Bluetooth LE | Experimental (position, lights, battery; no piece movement) |
| Millennium ChessLink (eONE, Exclusive, Supreme Tournament, King Performance) | Bluetooth LE | Experimental |
| DGT Pegasus | Bluetooth LE | Experimental (no piece recognition) |
| Square Off Pro | Bluetooth LE | Experimental (no piece recognition) |
| ChessUp, ChessUp 2 | Bluetooth LE | Experimental (no piece recognition, board keeps its own lights) |
| DGT e-Boards | USB / Bluetooth serial (desktop) | Experimental |
| Certabo | USB serial (desktop) | Experimental |
| Tabutronic, iChessOne, GoChess, Chessnut Evo | – | Planned, see [ROADMAP.md](ROADMAP.md) |

If you own a board, reports are the most useful contribution: see
[CONTRIBUTING.md](CONTRIBUTING.md).

## Platforms

Windows, Linux, macOS, Android and iOS from one codebase (Rust + [Tauri 2](https://tauri.app),
TypeScript UI). Downloads are on the GitHub Releases page.

| System | File | Notes |
| --- | --- | --- |
| Windows 10/11 | `…_x64-setup.exe` or `.msi` | Not code-signed: SmartScreen asks once (More info → Run anyway) |
| Linux | `.deb`, `.rpm` or `.AppImage` (x86-64 and ARM64) | See below |
| macOS 10.15+ | `.dmg` (Apple silicon and Intel) | Not notarised: see below |
| Android 8+ | `.apk` | |
| iPhone / iPad | unsigned `.ipa` | Sideloading only (AltStore, SideStore, TrollStore or your own signing) |

Package managers (they all fetch the same files from GitHub Releases):

| Where | How |
| --- | --- |
| Windows, Scoop | `scoop bucket add boardlink https://github.com/bleper2005/scoop-bucket` then `scoop install boardlink` |
| Windows, winget | `winget install bleper2005.Boardlink` (once the submission is accepted) |
| macOS, Homebrew | `brew install --cask bleper2005/tap/boardlink` |
| Android, Obtainium | Add app → paste `https://github.com/bleper2005/Boardlink`; updates come from Releases |
| iOS, AltStore / SideStore | Sources → add `https://raw.githubusercontent.com/bleper2005/Boardlink/main/altstore.json` |

### Linux

Bluetooth needs BlueZ running, which every desktop distribution has. The `.deb` and `.rpm`
install a udev rule so a Chessnut board on its USB cable works without root. With the
AppImage, add the rule yourself once:

```sh
echo 'KERNEL=="hidraw*", ATTRS{idVendor}=="2d80", TAG+="uaccess"' | sudo tee /etc/udev/rules.d/70-boardlink.rules
sudo udevadm control --reload && sudo udevadm trigger
```

Serial boards (DGT, Certabo) need your user in the `dialout` group:
`sudo usermod -aG dialout $USER`, then log out and back in.

### macOS

The app is not notarised by Apple. After copying it to Applications, the first start is
refused; allow it under System Settings → Privacy & Security → "Open Anyway", or run
`xattr -dr com.apple.quarantine /Applications/Boardlink.app`. macOS then asks once for
Bluetooth access.

## Fair play

Boardlink is an input device, like a mouse. On chess sites it only sends the moves you make
on your board and shows the moves your opponent made. The engine is never available during
online games.

## Building

Requirements: Rust (stable), Node 20+, and for Android the Android SDK + NDK and JDK 17+.

```sh
npm install
npm run tauri dev            # desktop, with hot reload
npm run tauri build          # desktop installers
npm run tauri android build  # Android APK/AAB (run `npm run tauri android init` once)
npm test                     # sync-logic tests
cargo test --manifest-path src-tauri/Cargo.toml   # protocol tests
```

On drives without symbolic-link support (exFAT), the Android step fails at the end; run
`tools/android-apk.sh` instead. `node tools/smoke.mjs` drives the built Windows app through
its real window as an end-to-end check.

`npm run dev` alone serves the UI in a browser with the virtual board, which is enough for
most UI work.

## Layout

- `src-tauri/src/board.rs` – board-agnostic types and the `Driver` trait
- `src-tauri/src/drivers/` – one file per board family (pure protocol code, unit tested)
- `src-tauri/src/manager.rs` – Bluetooth connection, state, LEDs
- `src/sync.ts` – compares the physical board with the game and finds the move played
- `src/inject/bridge.ts` – the script that runs inside chess sites
- `src/core/` – settings, the board link (move detection, lights) and the session model
- `src/modes/` – one file per way to play (engine, over the board, puzzles, Lichess, analysis)
- `src/ui/` – Preact components
- `docs/protocols/` – protocol notes per board

## Licence

GPL-3.0-or-later. Bundles Stockfish (GPL-3.0), tomitankChess (GPL-3.0), Lozza (free to use, see its licence file) and the cburnett piece set by Colin M.L.
Burnett (GPL-2.0-or-later). Boardlink is not affiliated with Chess.com, Lichess or any board
manufacturer.
