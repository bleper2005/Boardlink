//! Chessnut Air / Air+ / Pro / Go ("classic" protocol) and Chessnut Move, which shares the
//! position format but has coloured lights and its own battery command.
//! See docs/protocols/chessnut.md.

use crate::board::{Caps, Driver, Event, LedKind, Out, Position};
use uuid::{uuid, Uuid};

pub const BOARD_NOTIFY: Uuid = uuid!("1B7E8262-2877-41C3-B46E-CF057C562023");
pub const WRITE: Uuid = uuid!("1B7E8272-2877-41C3-B46E-CF057C562023");
pub const RESPONSE: Uuid = uuid!("1B7E8273-2877-41C3-B46E-CF057C562023");

/// Nibble -> FEN letter. 0 = empty.
const PIECES: [Option<char>; 16] = [
    None,
    Some('q'),
    Some('k'),
    Some('b'),
    Some('p'),
    Some('n'),
    Some('R'),
    Some('P'),
    Some('r'),
    Some('B'),
    Some('N'),
    Some('Q'),
    Some('K'),
    None,
    None,
    None,
];

pub fn matches_name(name: &str) -> bool {
    let n = name.to_ascii_lowercase();
    (n.starts_with("chessnut") && !n.contains("move")) || n == "smart chess"
}

pub fn matches_move_name(name: &str) -> bool {
    name.to_ascii_lowercase().starts_with("chessnut move")
}

#[derive(Default)]
pub struct Chessnut {
    last: Option<Position>,
    /// Chessnut Move profile.
    mv: bool,
}

impl Chessnut {
    pub fn moving() -> Self {
        Chessnut { last: None, mv: true }
    }
    fn battery_cmd(&self) -> Vec<u8> {
        if self.mv {
            vec![0x41, 0x01, 0x0C]
        } else {
            vec![0x29, 0x01, 0x00]
        }
    }
}

/// Chessnut Move lights: 0x43 0x20, then one nibble per square in the same order as the
/// position packet (0 off, 1 red, 2 green, 3 blue). We light in green.
pub fn encode_move_leds(squares: &[usize]) -> Vec<u8> {
    let mut out = vec![0u8; 34];
    out[0] = 0x43;
    out[1] = 0x20;
    for &s in squares.iter().filter(|s| **s < 64) {
        let i = (7 - s / 8) * 8 + (7 - s % 8);
        out[2 + i / 2] |= if i % 2 == 0 { 0x02 } else { 0x20 };
    }
    out
}

/// Chessnut square i: 0 = h8, 1 = g8, ... 7 = a8, 8 = h7, ... 63 = a1.
fn cn_to_index(i: usize) -> usize {
    let rank = 7 - i / 8;
    let file = 7 - i % 8;
    rank * 8 + file
}

pub fn decode_board(data: &[u8]) -> Option<Position> {
    if data.len() < 34 || data[0] != 0x01 {
        return None;
    }
    let mut p = Position::default();
    for i in 0..64 {
        let byte = data[2 + i / 2];
        let nib = if i % 2 == 0 { byte & 0x0F } else { byte >> 4 };
        p.0[cn_to_index(i)] = PIECES[nib as usize];
    }
    Some(p)
}

pub fn encode_leds(squares: &[usize]) -> Vec<u8> {
    let mut out = vec![0x0A, 0x08, 0, 0, 0, 0, 0, 0, 0, 0];
    for &s in squares {
        if s < 64 {
            let rank = s / 8;
            let file = s % 8;
            // byte 2 = rank 8 ... byte 9 = rank 1; bit 7 = a-file
            out[2 + (7 - rank)] |= 0x80 >> file;
        }
    }
    out
}

impl Driver for Chessnut {
    fn caps(&self) -> Caps {
        Caps {
            piece_recognition: true,
            leds: LedKind::PerSquare,
            moves_pieces: false,
            battery: true,
            experimental: self.mv,
        }
    }
    fn notify_chars(&self) -> Vec<Uuid> {
        vec![BOARD_NOTIFY, RESPONSE]
    }
    fn init(&mut self) -> Vec<Out> {
        vec![
            Out { ch: Some(WRITE), data: vec![0x21, 0x01, 0x00] },
            // lights may still be on from the last app
            Out { ch: Some(WRITE), data: if self.mv { encode_move_leds(&[]) } else { encode_leds(&[]) } },
            Out { ch: Some(WRITE), data: self.battery_cmd() },
        ]
    }
    fn poll(&mut self) -> Vec<Out> {
        vec![Out { ch: Some(WRITE), data: self.battery_cmd() }]
    }
    fn on_data(&mut self, ch: Option<Uuid>, data: &[u8]) -> Vec<Event> {
        match ch {
            Some(c) if c == BOARD_NOTIFY => match decode_board(data) {
                Some(p) if self.last != Some(p) => {
                    self.last = Some(p);
                    vec![Event::Position(p)]
                }
                _ => vec![],
            },
            Some(c) if c == RESPONSE => {
                // 2A 02 <pct> <x>; some firmware puts a charging flag in bit 7 of pct.
                if data.len() >= 5 && data[0] == 0x41 && data[1] == 0x03 && data[2] == 0x0C {
                    // Chessnut Move: 41 03 0C <charging> <percent>
                    vec![Event::Battery { percent: data[4].min(100), charging: Some(data[3] == 1) }]
                } else if data.len() >= 3 && data[0] == 0x2A && data[2] != 0 {
                    let raw = data[2];
                    let (percent, charging) = if raw & 0x80 != 0 {
                        (raw & 0x7F, Some(true))
                    } else {
                        (raw, data.get(3).map(|b| *b == 1))
                    };
                    vec![Event::Battery { percent: percent.min(100), charging }]
                } else {
                    vec![]
                }
            }
            _ => vec![],
        }
    }
    fn leds(&mut self, squares: &[usize]) -> Vec<Out> {
        let data = if self.mv { encode_move_leds(squares) } else { encode_leds(squares) };
        vec![Out { ch: Some(WRITE), data }]
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::board::square_index;

    #[test]
    fn reference_start_position_packet() {
        // Bytes published in an independent write-up of the protocol (see docs/protocols/chessnut.md).
        let mut pkt = vec![0x01, 0x24];
        pkt.extend([0x58, 0x23, 0x31, 0x85, 0x44, 0x44, 0x44, 0x44]);
        pkt.extend([0u8; 16]);
        pkt.extend([0x77, 0x77, 0x77, 0x77, 0xA6, 0xC9, 0x9B, 0x6A]);
        pkt.extend([0u8; 4]); // timestamp
        assert_eq!(decode_board(&pkt), Some(Position::start()));
        // A packet without the trailing timestamp still decodes.
        assert_eq!(decode_board(&pkt[..34]), Some(Position::start()));
        // e4 lights rank 4 (byte index 6), bit 3.
        let leds = encode_leds(&[square_index("e4").unwrap()]);
        assert_eq!(leds, vec![0x0A, 0x08, 0, 0, 0, 0, 0x08, 0, 0, 0]);
    }

    #[test]
    fn move_profile() {
        // e2: row 6 (rank 2), protocol column 3 (e) -> nibble 51 -> byte 25, high nibble
        let cmd = encode_move_leds(&[square_index("e2").unwrap(), square_index("h8").unwrap()]);
        assert_eq!(cmd.len(), 34);
        assert_eq!(&cmd[..3], &[0x43, 0x20, 0x02]);
        assert_eq!(cmd[2 + 25], 0x20);
        let mut d = Chessnut::moving();
        assert_eq!(d.poll()[0].data, vec![0x41, 0x01, 0x0C]);
        let ev = d.on_data(Some(RESPONSE), &[0x41, 0x03, 0x0C, 0x01, 77]);
        assert_eq!(ev, vec![Event::Battery { percent: 77, charging: Some(true) }]);
        assert!(matches_move_name("Chessnut Move") && !matches_name("Chessnut Move"));
    }

    #[test]
    fn decodes_start_position() {
        let mut d = vec![0x01, 0x24];
        d.extend_from_slice(&[
            0x58, 0x23, 0x31, 0x85, 0x44, 0x44, 0x44, 0x44, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0x77, 0x77, 0x77, 0x77, 0xA6, 0xC9, 0x9B, 0x6A,
        ]);
        d.extend_from_slice(&[0, 0, 0, 0]);
        let p = decode_board(&d).unwrap();
        assert_eq!(p, Position::start());
    }

    #[test]
    fn leds_e2_e4() {
        let sq = [square_index("e2").unwrap(), square_index("e4").unwrap()];
        assert_eq!(encode_leds(&sq), vec![0x0A, 0x08, 0, 0, 0, 0, 0x08, 0, 0x08, 0]);
    }

    #[test]
    fn names() {
        assert!(matches_name("Chessnut Air"));
        assert!(matches_name("Chessnut Go"));
        assert!(!matches_name("Chessnut Move"));
    }
}
