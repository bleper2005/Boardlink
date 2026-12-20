# DGT Pegasus

Status: experimental, untested on hardware. Source: the community notes at
https://dgtcentaurmods.github.io/pegasus-protocol (reverse engineered, not official).

## Transport

Bluetooth LE, Nordic UART service `6E400001-B5A3-F393-E0A9-E50E24DCCA9E`.

| Characteristic | UUID | Use |
| --- | --- | --- |
| RX | `6E400002-…` | app writes commands |
| TX | `6E400003-…` | board notifies |

## Messages from the board

`type, 0x00, total length (header included), payload`

| Type | Meaning | Payload |
| --- | --- | --- |
| `0x86` | full board | 64 bytes, 0 empty / 1 occupied, a8 first, h1 last |
| `0x8E` | one square changed | field (0 = a8 … 63 = h1), 1 placed / 0 lifted |
| `0xA0` | battery | charge (88 = full), 7 zero bytes, 1 = charging |

The board senses occupancy only; it does not know which piece stands where.

## Commands

Single ASCII characters: `@` reset, `B` full board, `D` start change reports, `L` battery.

- Developer key, sent first: `63 07 BE F5 AE DD A9 5F 00`. Without it the board reports
  nothing useful and the lights stay off.
- Lights off: `60 02 00 00`
- Lights on: `60 <n+5> 05 <speed 1-7> <0 pulse / 1 flash once> <intensity 1-4> <field>… 00`
