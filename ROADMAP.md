# Roadmap

## 0.1 – first usable version
- [x] Driver architecture, Chessnut classic protocol, Millennium ChessLink (experimental)
- [x] Virtual board
- [x] Stockfish games, over-the-board recording, PGN copy
- [x] Lichess Board API (pairing, AI, friend challenges, clocks, draw/resign)
- [x] Chess.com bridge
- [x] Windows build, Android build, CI with unsigned iOS IPA

## 0.2 – more boards
- [x] DGT e-Board over USB serial and classic Bluetooth (desktop, experimental)
- [x] DGT Pegasus (BLE, experimental)
- [x] Certabo (USB serial, learns pieces from the starting position; experimental)
- [x] Extra engines (Lozza, tomitankChess), puzzles, saved games, auto-reconnect
- [ ] Serial boards on Android (USB host)
- [x] Square Off Pro (BLE, experimental)
- [ ] More occupancy-only boards (Tabutronic Sentio, GoChess)
- [ ] Chessnut over USB HID on Windows
- [ ] Chessnut Move / Evo

## 0.3 – more play
- [ ] More sites through bridge adapters (the adapter interface is in `src/inject/bridge.ts`)
- [ ] FICS (free internet chess server) client
- [x] Clocks and time controls for engine and over-the-board games
- [ ] Import games stored on the board (Chessnut offline games)
- [ ] Analysis / position setup from the board, opening trainer, puzzles on the board
- [ ] Game library with PGN export and share

## Stores
- [ ] Microsoft Store (MSIX)
- [ ] Samsung Galaxy Store
- [ ] F-Droid (reproducible build recipe)
- [ ] GitHub Releases: Windows installer, APK, unsigned IPA
