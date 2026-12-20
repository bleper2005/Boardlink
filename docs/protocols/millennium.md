# Millennium ChessLink (Bluetooth LE)

From Millennium's published ChessLink protocol description and domschl/python-mchess.
Experimental: not verified by us on hardware.

- Notify characteristic `49535343-1e4d-4bd9-ba61-23c647249616`, write characteristic
  `49535343-8841-43f4-a8d4-ecbe34729bb3`. Advertised name contains `MILLENNIUM CHESS`.
- ASCII messages: command letter, data, then a two-digit upper-case hex XOR of all preceding
  characters. Every byte carries odd parity in bit 7.
- `V` version → `vXXXX`; `S` status → `s` + 64 squares (a8…h8, a7…h1; `.` = empty, FEN letters)
- `W0203` – report the position whenever it changes
- `L` + slot time + 81 LED patterns (two hex digits each); LEDs sit on the square corners,
  numbered down the a-file edge first (LED 1 at a8 corner, 9 at a1, 73 at h8, 81 at h1)
- `X` – all LEDs off

Open question: LED numbering between the documented corners is inferred.
