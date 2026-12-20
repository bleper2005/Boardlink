# ChessUp / ChessUp 2

Status: experimental, untested on hardware. Source: the open-source
[chessupdriver](https://github.com/mono424/chessupdriver) by Khadim Fall (ChessUp publishes no
protocol).

## Transport

Bluetooth LE, Nordic UART service `6E400001-B5A3-F393-E0A9-E50E24DCCA9E`; write `6E400002-…`,
notify `6E400003-…`.

## Messages

Binary. Messages have no length field; the first byte (or two) tells the type and the size.

| Direction | Bytes | Meaning |
| --- | --- | --- |
| app → board | `50` | start streaming the sensor state |
| board → app | `FD FD` + 8 bytes | sensor state: one byte per rank from rank 8 down, a-file in the lowest bit |
| app → board | `67` | ask for the board's game position |
| board → app | `67` + 64 squares (a1 first) + 8 bytes | game position; square codes 0–5 `PRNBQK`, 8–13 `prnbqk`, 64 empty |
| board → app | `A3 35` + from file, from rank, to file, to rank | move made on the board |
| app → board | `21` | acknowledge that move |
| board → app | `B8` square piece / `BB` | piece touched / released |
| board → app | `33` flag | battery charging |
| board → app | `B2` + 16 bytes | board information |

## What Boardlink uses

The board runs its own game and lights. Boardlink only reads which squares are occupied (sensor
stream, with the game position as a fallback until the first sensor message) and acknowledges
moves. It does not drive the board's lights.
