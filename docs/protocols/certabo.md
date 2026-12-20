# Certabo (USB serial)

From the official Certabo software and haklein/certabo-lichess (GPL-3). Experimental here.

- CP210x USB serial, 38400 8N1.
- The board streams text lines with 320 decimal numbers: 5 tag bytes for each of 64 squares,
  starting at a8, rank by rank. A square is empty when more than two of its five bytes are 0.
- Pieces are identified by their RFID tag, so the tags must be learned: Boardlink does this
  automatically the first time it sees the starting position.
- Lights: 8 raw bytes, one per rank from rank 8, bit 0 = a-file.
