# Square Off Pro

Status: experimental, untested on hardware. Source: the open-source
[squareoffdriver](https://github.com/mono424/squareoffdriver) by Khadim Fall, itself based on
reverse-engineered notes (Square Off publishes no protocol).

## Transport

Bluetooth LE, Nordic UART service `6E400001-B5A3-F393-E0A9-E50E24DCCA9E`; write `6E400002-…`,
notify `6E400003-…`.

## Messages

ASCII, `code#body*` in both directions.

| Direction | Message | Meaning |
| --- | --- | --- |
| app → board | `14#1*` | new game (board answers `14#GO*`) |
| app → board | `30#R*` | ask for the full board |
| board → app | `30#<64 × 0/1>*` | occupancy, ordered a1…a8, b1…b8, … h8 |
| board → app | `0#e2u*` / `0#e2d*` | piece lifted from / put down on e2 |
| app → board | `25#e2e4*` | light these squares (empty body: none) |
| app → board | `4#*` | ask for battery (board answers `22#<percent>*`) |
| app → board | `27#ck*` `wt` `bl` `dw` | game events: check, White wins, Black wins, draw |

The board senses occupancy only.
