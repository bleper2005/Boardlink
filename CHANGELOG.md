# Changelog

## 1.1.0

New
- Linux: `.deb`, `.rpm` and AppImage for x86-64 and ARM64
- macOS: one `.dmg` for Apple silicon and Intel
- Chessnut boards on a USB cable now work on Linux and macOS too, not only Windows
- ChessUp and ChessUp 2 boards (experimental)
- Android: the APK now also runs on 32-bit ARM phones

## 1.0.0

New
- Chessnut boards can be connected with their USB cable on Windows, next to Bluetooth
- A game against the engine or over the board survives the app being closed: Continue on the
  Play page picks it up, clocks included
- New game button after a game
- Saved games can be reviewed with engine evaluation
- Promotion piece choice when playing on screen
- The system back button returns to the Play page or asks before leaving a game
- "Copy diagnostics" on the Board page: board type, state and recent messages for bug reports
- A button that leads back to the app from any page reached through a chess site
- Short guide to playing on the board, in Settings

Fixed
- A wrong puzzle move was refused again every half second until the piece was put back
- While carrying out the opponent's move, the lights could go out when a piece was lifted
- Lichess: a dropped connection ended the game view; it now reconnects. A clock update that
  arrived before the move confirmation could revert the move just played
- A Bluetooth disconnect report arriving late could clear a newer connection
- An engine that crashed or stayed silent left the game waiting forever
- Castling by moving the rook first was taken as a rook move
- Replays of games that start with Black to move began from the wrong position
- Damaged stored settings could stop the app from starting

Under the hood
- Board commands are spaced out, as a library tested on a real Chessnut Go does
- Every board driver is tested against random and truncated input
- `tools/uitest.mjs` drives the interface in a headless browser

## 0.4.0

First public release.

- Chess.com in a full web view, with a bridge that relays moves from the board and lights up
  the opponent's moves
- Lichess through the Board API: pairings, AI games, friend challenges, incoming challenges
- Three offline engines (Stockfish, Lozza, tomitankChess), six levels each, optional clocks
- Puzzles, analysis of any position set up on the board, over-the-board recording
- Game library with replay, PGN import and export
- Boards: Chessnut Air / Air+ / Pro / Go; experimental Chessnut Move, Millennium ChessLink,
  DGT Pegasus, Square Off Pro, DGT serial, Certabo
- A piece in the hand is recognised as a move in progress instead of a wrong position
- "Move confirmation" setting: how long a piece must rest before the move counts
- Virtual board for trying the app without hardware
- Light and dark themes, four board colours

Not yet tried on real hardware by the author. Please open an issue with what you see.
