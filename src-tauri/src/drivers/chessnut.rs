//! Chessnut Air / Air+ / Pro / Go ("classic" protocol). See docs/protocols/chessnut.md.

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

#[derive(Default)]
pub struct Chessnut {
    last: Option<Position>,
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
            experimental: false,
        }
    }
    fn notify_chars(&self) -> Vec<Uuid> {
        vec![BOARD_NOTIFY, RESPONSE]
    }
    fn init(&mut self) -> Vec<Out> {
        vec![
            Out { ch: Some(WRITE), data: vec![0x21, 0x01, 0x00] },
            Out { ch: Some(WRITE), data: vec![0x29, 0x01, 0x00] },
        ]
    }
    fn poll(&mut self) -> Vec<Out> {
        vec![Out { ch: Some(WRITE), data: vec![0x29, 0x01, 0x00] }]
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
                if data.len() >= 3 && data[0] == 0x2A && data[2] != 0 {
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
        vec![Out { ch: Some(WRITE), data: encode_leds(squares) }]
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::board::square_index;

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
