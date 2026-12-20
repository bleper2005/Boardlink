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

## Open questions
- Whether the Go differs from the Air in any packet (sources treat them as identical).
- MTU: the 38-byte report needs an ATT MTU of at least 41.
