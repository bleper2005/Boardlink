# Chessnut Air / Air+ / Pro / Go (Bluetooth LE)

Collected from public community notes and open-source clients (rmarabini/chessnutair,
NSStudent/EasyLinkSwiftSDK, the official chessnutech/EasyLinkSDK for USB). Not yet verified
by us on hardware.

## GATT
| Purpose | UUID |
| --- | --- |
| Board state (notify) | `1B7E8262-2877-41C3-B46E-CF057C562023` |
| Commands (write) | `1B7E8272-2877-41C3-B46E-CF057C562023` |
| Responses (notify) | `1B7E8273-2877-41C3-B46E-CF057C562023` |

Devices advertise a name starting with `Chessnut` (the Move uses a different command set).

## Commands
- `21 01 00` – start real-time position reports
- `29 01 00` – battery query; reply `2A 02 <percent> <flag>` (charging flag differs between
  sources: byte 3 = 1, or bit 7 of the percent byte; we accept both)
- `0A 08 r8 r7 r6 r5 r4 r3 r2 r1` – LEDs, one byte per rank from rank 8 to rank 1, bit 7 = a-file
- `27 01 00` / `27 01 01` – BLE / MCU version
- `0B 04 fh fl dh dl` – beep (frequency Hz, duration ms), seen in the USB SDK

## Position report (38 bytes)
`01 24` + 32 data bytes + 4 trailing bytes. Two squares per byte, low nibble first.
Square order: h8, g8 … a8, h7 … a1.

Nibble codes: 0 empty, 1 q, 2 k, 3 b, 4 p, 5 n, 6 R, 7 P, 8 r, 9 B, A N, B Q, C K.

## USB (HID)
The same commands and reports travel over the USB cable as HID reports: vendor id `2D80`,
product id `80xx`–`86xx`. The first byte of each report is the packet's first byte (`01`
position, `2A` battery reply). Commands should be spaced about 200 ms apart; the board drops
commands that follow each other too closely. Boardlink uses this on Windows as a second way
to connect.

## Open questions
- MTU: the 38-byte report needs an ATT MTU of at least 41. Android requests 517 on connect.

## Cross-checks

The driver has not been run on hardware yet. It agrees byte for byte with two independent
descriptions of the protocol:

- [EasyLinkSwiftSDK](https://github.com/NSStudent/EasyLinkSwiftSDK): UUIDs, real-time mode
  command, piece codes, square order, LED command, battery reply, and the Chessnut Move profile
  (battery `41 01 0C` → `41 03 0C <charging> <percent>`, lights `43 20` + one nibble per square).
- The "Chessnut Air BLE protocol emulation" write-up by joojoooo (GitHub gist), whose starting
  position packet is a unit test in `chessnut.rs`. It also notes that the command characteristic
  accepts writes with response only, and that position packets repeat about every 200 ms.
- [rustylink-chess](https://crates.io/crates/rustylink-chess), a Rust library whose author
  tested it on a Chessnut Go over USB: same start command, piece codes, square order, LED
  command and battery reply. This is the only source checked against the Go itself.
