# Roadmap

## 0.1 – first usable version
- [x] Driver architecture, Chessnut classic protocol, Millennium ChessLink (experimental)
- [x] Virtual board
- [x] Stockfish games, over-the-board recording, PGN copy
- [x] Lichess Board API (pairing, AI, friend challenges, clocks, draw/resign)
- [x] Chess.com bridge
- [x] Windows build, Android build, CI with unsigned iOS IPA

## 0.2 – more boards
- [ ] DGT e-Board over USB serial and classic Bluetooth (needs a serial transport)
- [ ] DGT Pegasus (BLE)
- [ ] Certabo (USB serial, RFID calibration step)
- [ ] Occupancy-only boards (Tabutronic Sentio, Square Off, GoChess): lift/place tracking
- [ ] Chessnut over USB HID on Windows
- [ ] Chessnut Move / Evo

## 0.3 – more play
- [ ] More sites through bridge adapters (the adapter interface is in `src/inject/bridge.ts`)
- [ ] FICS (free internet chess server) client
- [ ] Clocks and time controls for engine and over-the-board games
- [ ] Import games stored on the board (Chessnut offline games)
- [ ] Analysis / position setup from the board, opening trainer, puzzles on the board
- [ ] Game library with PGN export and share

## Stores
- [ ] Microsoft Store (MSIX)
- [ ] Samsung Galaxy Store
- [ ] F-Droid (reproducible build recipe)
- [ ] GitHub Releases: Windows installer, APK, unsigned IPA
