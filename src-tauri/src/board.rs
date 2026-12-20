//! Board-agnostic types shared by every driver.

use serde::Serialize;

/// 64 squares, index = rank * 8 + file (a1 = 0, h1 = 7, a8 = 56, h8 = 63).
/// Each entry is a FEN piece letter ('P', 'n', ...) or None for empty.
/// For boards without piece recognition, occupied squares use '?'.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Position(pub [Option<char>; 64]);

impl Default for Position {
    fn default() -> Self {
        Position([None; 64])
    }
}

impl Position {
    pub fn from_placement(fen: &str) -> Option<Position> {
        let board = fen.split_whitespace().next()?;
        let mut sq = [None; 64];
        let ranks: Vec<&str> = board.split('/').collect();
        if ranks.len() != 8 {
            return None;
        }
        for (i, rank) in ranks.iter().enumerate() {
            let r = 7 - i;
            let mut f = 0usize;
            for c in rank.chars() {
                if let Some(d) = c.to_digit(10) {
                    f += d as usize;
                } else {
                    if f > 7 {
                        return None;
                    }
                    sq[r * 8 + f] = Some(c);
                    f += 1;
                }
            }
            if f != 8 {
                return None;
            }
        }
        Some(Position(sq))
    }

    /// FEN piece-placement field (first field of a FEN).
    pub fn placement(&self) -> String {
        let mut out = String::new();
        for r in (0..8).rev() {
            let mut empty = 0;
            for f in 0..8 {
                match self.0[r * 8 + f] {
                    None => empty += 1,
                    Some(c) => {
                        if empty > 0 {
                            out.push_str(&empty.to_string());
                            empty = 0;
                        }
                        out.push(c);
                    }
                }
            }
            if empty > 0 {
                out.push_str(&empty.to_string());
            }
            if r > 0 {
                out.push('/');
            }
        }
        out
    }

    pub fn start() -> Position {
        Position::from_placement("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR").unwrap()
    }
}

/// Square name ("e4") -> index.
pub fn square_index(name: &str) -> Option<usize> {
    let b = name.as_bytes();
    if b.len() != 2 {
        return None;
    }
    let f = b[0].wrapping_sub(b'a') as usize;
    let r = b[1].wrapping_sub(b'1') as usize;
    (f < 8 && r < 8).then_some(r * 8 + f)
}

#[derive(Clone, Copy, Serialize, Debug, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum LedKind {
    None,
    /// One LED per square.
    PerSquare,
    /// 9x9 LEDs on square corners (Millennium style); a square lights its 4 corners.
    Corners,
}

#[derive(Clone, Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Caps {
    /// Board reports which piece is on each square (RFID etc.).
    pub piece_recognition: bool,
    pub leds: LedKind,
    /// Board can move pieces itself (Chessnut Move, Square Off).
    pub moves_pieces: bool,
    pub battery: bool,
    /// Driver is new / untested on real hardware.
    pub experimental: bool,
}

/// Something a driver wants the transport to send.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Out {
    /// BLE characteristic to write; None for serial transports.
    pub ch: Option<uuid::Uuid>,
    pub data: Vec<u8>,
}

#[derive(Clone, Debug, PartialEq)]
pub enum Event {
    Position(Position),
    Battery { percent: u8, charging: Option<bool> },
    Info(String),
    /// The driver wants these commands sent (e.g. ask for a full board after a change).
    Request(Vec<Out>),
}

/// A board protocol. Pure: parses bytes and builds commands, no I/O.
pub trait Driver: Send + Sync {
    fn caps(&self) -> Caps;
    /// Characteristics to subscribe to (BLE) before sending `init`.
    fn notify_chars(&self) -> Vec<uuid::Uuid> {
        vec![]
    }
    /// Serial speed, for serial transports.
    fn baud(&self) -> u32 {
        9600
    }
    fn init(&mut self) -> Vec<Out>;
    /// Sent every few seconds while connected (battery polls, keepalives).
    fn poll(&mut self) -> Vec<Out> {
        vec![]
    }
    fn on_data(&mut self, ch: Option<uuid::Uuid>, data: &[u8]) -> Vec<Event>;
    /// Light exactly these squares (indexes 0..64); empty = all off.
    fn leds(&mut self, squares: &[usize]) -> Vec<Out>;
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn placement_roundtrip() {
        let p = Position::start();
        assert_eq!(p.placement(), "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR");
        assert_eq!(p.0[square_index("e1").unwrap()], Some('K'));
        assert_eq!(p.0[square_index("d8").unwrap()], Some('q'));
    }
}
