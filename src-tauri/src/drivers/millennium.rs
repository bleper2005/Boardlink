//! Millennium ChessLink protocol (eONE, Exclusive, Supreme Tournament, King Performance via
//! the ChessLink BLE module). See docs/protocols/millennium.md. EXPERIMENTAL: untested on hardware.

use crate::board::{Caps, Driver, Event, LedKind, Out, Position};
use uuid::{uuid, Uuid};

pub const NOTIFY: Uuid = uuid!("49535343-1e4d-4bd9-ba61-23c647249616");
pub const WRITE: Uuid = uuid!("49535343-8841-43f4-a8d4-ecbe34729bb3");

pub fn matches_name(name: &str) -> bool {
    name.to_ascii_uppercase().contains("MILLENNIUM CHESS")
}

fn odd_parity(b: u8) -> u8 {
    let b = b & 0x7F;
    if b.count_ones() % 2 == 0 {
        b | 0x80
    } else {
        b
    }
}

/// Append XOR checksum (two upper-case hex digits) and odd parity.
pub fn encode(msg: &str) -> Vec<u8> {
    let x = msg.bytes().fold(0u8, |a, c| a ^ c);
    let full = format!("{msg}{x:02X}");
    full.bytes().map(odd_parity).collect()
}

fn reply_len(cmd: u8) -> Option<usize> {
    Some(match cmd {
        b'v' => 7,
        b's' => 67,
        b'l' | b'x' => 3,
        b'w' | b'r' => 7,
        _ => return None,
    })
}

fn checksum_ok(msg: &[u8]) -> bool {
    let n = msg.len();
    let x = msg[..n - 2].iter().fold(0u8, |a, c| a ^ c);
    let hex = format!("{x:02X}");
    hex.as_bytes() == &msg[n - 2..]
}

#[derive(Default)]
pub struct Millennium {
    buf: Vec<u8>,
    last: Option<Position>,
}

/// LED index (0..81) for corner at file line `fl` (0..=8, a-side = 0) and rank line `rl`
/// (0..=8, rank-8 side = 0).
fn led_index(fl: usize, rl: usize) -> usize {
    fl * 9 + rl
}

impl Driver for Millennium {
    fn caps(&self) -> Caps {
        Caps { piece_recognition: true, leds: LedKind::Corners, moves_pieces: false, battery: false, experimental: true }
    }
    fn notify_chars(&self) -> Vec<Uuid> {
        vec![NOTIFY]
    }
    fn init(&mut self) -> Vec<Out> {
        vec![
            Out { ch: Some(WRITE), data: encode("V") },
            // E2ROM address 02 = 03: send status on any change
            Out { ch: Some(WRITE), data: encode("W0203") },
            Out { ch: Some(WRITE), data: encode("S") },
        ]
    }
    fn on_data(&mut self, _ch: Option<Uuid>, data: &[u8]) -> Vec<Event> {
        self.buf.extend(data.iter().map(|b| b & 0x7F));
        let mut events = vec![];
        loop {
            // resync to a known reply letter
            while let Some(&c) = self.buf.first() {
                if reply_len(c).is_some() {
                    break;
                }
                self.buf.remove(0);
            }
            let Some(&cmd) = self.buf.first() else { break };
            let len = reply_len(cmd).unwrap();
            if self.buf.len() < len {
                break;
            }
            let msg: Vec<u8> = self.buf.drain(..len).collect();
            if !checksum_ok(&msg) {
                continue;
            }
            match cmd {
                b's' => {
                    let mut p = Position::default();
                    for i in 0..64 {
                        let c = msg[1 + i] as char;
                        let idx = (7 - i / 8) * 8 + i % 8; // a8..h8, a7..h7, ...
                        p.0[idx] = if "KQRBNPkqrbnp".contains(c) { Some(c) } else { None };
                    }
                    if self.last != Some(p) {
                        self.last = Some(p);
                        events.push(Event::Position(p));
                    }
                }
                b'v' => events.push(Event::Info(format!(
                    "Millennium firmware {}.{}",
                    String::from_utf8_lossy(&msg[1..3]),
                    String::from_utf8_lossy(&msg[3..5])
                ))),
                _ => {}
            }
        }
        events
    }
    fn leds(&mut self, squares: &[usize]) -> Vec<Out> {
        if squares.is_empty() {
            return vec![Out { ch: Some(WRITE), data: encode("X") }];
        }
        let mut leds = [false; 81];
        for &s in squares.iter().filter(|s| **s < 64) {
            let (f, r) = (s % 8, s / 8);
            for fl in f..=f + 1 {
                for rl in (7 - r)..=(8 - r) {
                    leds[led_index(fl, rl)] = true;
                }
            }
        }
        let mut msg = String::from("L32");
        for on in leds {
            msg.push_str(if on { "FF" } else { "00" });
        }
        vec![Out { ch: Some(WRITE), data: encode(&msg) }]
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn version_command_matches_reference() {
        // python-mchess log: V + "56" with odd parity = D6 B5 B6
        assert_eq!(encode("V"), vec![0xD6, 0xB5, 0xB6]);
    }
    #[test]
    fn parses_status() {
        let mut d = Millennium::default();
        let mut body = String::from("s");
        body.push_str("rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR");
        let x = body.bytes().fold(0u8, |a, c| a ^ c);
        body.push_str(&format!("{x:02X}"));
        let wire: Vec<u8> = body.bytes().map(odd_parity).collect();
        let ev = d.on_data(None, &wire[..30]);
        assert!(ev.is_empty());
        let ev = d.on_data(None, &wire[30..]);
        assert_eq!(ev, vec![Event::Position(Position::start())]);
    }
}
