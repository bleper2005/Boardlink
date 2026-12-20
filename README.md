# Boardlink

Free, open-source companion app for electronic chessboards. Connect your board over
Bluetooth and play on chess sites or against the built-in engine, moving real pieces.

Status: early (0.1). The name is a working title.

## What it does

- **Chess.com** – opens the real chess.com site in the app window (a normal, full web view, so
  sign-in, text boxes and every page work as in a browser). A small bridge relays your moves
  from the board and lights up the opponent's moves.
- **Lichess** – sign in with OAuth and play rapid/classical pairings, AI games or friend
  challenges through the official Board API.
- **Play the computer** – Stockfish runs on the device, offline, six strength levels.
- **Over the board** – record a two-player game and copy the PGN.
- **Virtual board** – an on-screen stand-in for a real board, for trying the app and for
  developing without hardware.
- Board lights guide you: squares that differ from the game position light up, so you always
  see which piece to move for your opponent. Optional spoken moves.

## Boards

| Board | Connection | State |
| --- | --- | --- |
| Chessnut Air, Air+, Pro, Go | Bluetooth LE | Implemented from public protocol notes, needs hardware reports |
| Millennium ChessLink (eONE, Exclusive, Supreme Tournament, King Performance) | Bluetooth LE | Experimental |
| DGT (USB/Bluetooth e-Boards, Pegasus), Certabo, Square Off, Tabutronic, iChessOne, ChessUp | – | Planned, see [ROADMAP.md](ROADMAP.md) |

If you own a board, reports are the most useful contribution: see
[CONTRIBUTING.md](CONTRIBUTING.md).

## Platforms

Windows, Android and iOS from one codebase (Rust + [Tauri 2](https://tauri.app), TypeScript UI).
Linux and macOS builds should work but are not packaged yet.

Downloads are on the GitHub Releases page. The iOS build is an unsigned `.ipa` for sideloading
(AltStore, SideStore, TrollStore or your own signing); it is not on the App Store.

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

`npm run dev` alone serves the UI in a browser with the virtual board, which is enough for
most UI work.

## Layout

- `src-tauri/src/board.rs` – board-agnostic types and the `Driver` trait
- `src-tauri/src/drivers/` – one file per board family (pure protocol code, unit tested)
- `src-tauri/src/manager.rs` – Bluetooth connection, state, LEDs
- `src/sync.ts` – compares the physical board with the game and finds the move played
- `src/inject/bridge.ts` – the script that runs inside chess sites
- `src/main.ts` – UI
- `docs/protocols/` – protocol notes per board

## Licence

GPL-3.0-or-later. Bundles Stockfish (GPL-3.0), tomitankChess (GPL-3.0), Lozza (free to use, see its licence file) and the cburnett piece set by Colin M.L.
Burnett (GPL-2.0-or-later). Boardlink is not affiliated with Chess.com, Lichess or any board
manufacturer.
