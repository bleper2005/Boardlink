# DGT e-Board (serial: USB and classic Bluetooth)

From the DGT protocol as implemented in picochess (GPL-3). Experimental here.

- Serial 9600 8N1.
- Commands are single bytes: `0x42` send board, `0x4B` send updates (nice mode), `0x4D` version,
  `0x45` serial number, `0x4C` battery (Bluetooth boards).
- Replies: id byte with bit 7 set, then a 14-bit length in two 7-bit bytes (counts the 3 header
  bytes), then the payload (all bytes below 0x80).
  - `0x86` board dump: 64 bytes, a8 first, rank by rank to h1
  - `0x8E` field update (we answer by asking for a full dump)
  - `0x93` version, `0xA0` battery
- Piece codes: 0 empty, 1 P, 2 R, 3 N, 4 B, 5 K, 6 Q, 7 p, 8 r, 9 n, A b, B k, C q.
- Classic e-Boards have no lights. The Pegasus (Bluetooth LE, lights, no piece recognition) is
  not covered yet.
