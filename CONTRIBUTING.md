# Contributing

## Reporting how your board works

Open an issue with the board model, firmware version if you know it, your phone/PC, and what
happened. In the app, Board → "Test lights" and the live piece view tell you quickly whether
the pieces and lights are mapped correctly.

## Adding a board

1. Write the protocol down in `docs/protocols/<board>.md` with sources.
2. Add `src-tauri/src/drivers/<board>.rs` implementing `Driver` (see `chessnut.rs`). A driver
   is pure: it turns incoming bytes into `Event`s and builds outgoing commands. No I/O.
3. Add unit tests with real captured packets.
4. Register it in `drivers/mod.rs` (name matching for the Bluetooth scan).

Only use protocol facts from public documentation or your own captures of your own board.
Do not copy code from projects whose licence is incompatible with GPL-3.0.

## Adding a chess site

Sites with an official API (like Lichess) get a client in `src/`. Sites without one get an
adapter in `src/inject/bridge.ts`: `read()` returns the current FEN and which side the user
plays, `move()` submits a move. The site's host must also be added to
`src-tauri/capabilities/sites.json` and to `site_url` in `src-tauri/src/lib.rs`.
Adapters must only relay the user's own moves.
