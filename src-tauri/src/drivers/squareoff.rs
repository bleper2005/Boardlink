//! Square Off Pro (Bluetooth LE, Nordic UART, ASCII messages "code#body*"). The board senses
//! which squares are occupied but not which piece is on them. See docs/protocols/squareoff.md.
//! EXPERIMENTAL: written from a community driver, untested on hardware.

use crate::board::{Caps, Driver, Event, LedKind, Out, Position};
use uuid::{uuid, Uuid};

pub const WRITE: Uuid = uuid!("6e400002-b5a3-f393-e0a9-e50e24dcca9e");
pub const NOTIFY: Uuid = uuid!("6e400003-b5a3-f393-e0a9-e50e24dcca9e");

pub fn matches_name(name: &str) -> bool {
    let n = name.to_ascii_uppercase().replace([' ', '_', '-'], "");
    n.contains("SQUAREOFF")
}

fn msg(code: &str, body: &str) -> Out {
    Out { ch: Some(WRITE), data: format!("{code}#{body}*").into_bytes() }
}

fn name(i: usize) -> String {
    format!("{}{}", (b'a' + (i % 8) as u8) as char, i / 8 + 1)
}

#[derive(Default)]
pub struct SquareOff {
    buf: Vec<u8>,
    occupied: Option<[bool; 64]>,
}

impl SquareOff {
    fn position(&self) -> Option<Event> {
        let occ = self.occupied?;
        let mut p = Position::default();
        for (i, &on) in occ.iter().enumerate() {
            p.0[i] = on.then_some('?');
        }
        Some(Event::Position(p))
    }
}

impl Driver for SquareOff {
    fn caps(&self) -> Caps {
        Caps { piece_recognition: false, leds: LedKind::PerSquare, moves_pieces: false, battery: true, experimental: true }
    }
    fn notify_chars(&self) -> Vec<Uuid> {
        vec![NOTIFY]
    }
    fn init(&mut self) -> Vec<Out> {
        vec![msg("14", "1"), msg("30", "R"), msg("4", "")]
    }
    fn poll(&mut self) -> Vec<Out> {
        vec![msg("4", "")]
    }
    fn on_data(&mut self, _ch: Option<Uuid>, data: &[u8]) -> Vec<Event> {
        self.buf.extend_from_slice(data);
        if self.buf.len() > 1000 {
            self.buf.clear();
        }
        let mut events = vec![];
        while let Some(end) = self.buf.iter().position(|&b| b == b'*') {
            let raw: Vec<u8> = self.buf.drain(..=end).collect();
            let text = String::from_utf8_lossy(&raw[..raw.len() - 1]).into_owned();
            let Some((code, body)) = text.split_once('#') else { continue };
            match code.trim() {
                // Full board: 64 characters, a1..a8, b1..b8, ... h8.
                "30" if body.len() >= 64 => {
                    let mut occ = [false; 64];
                    for (i, c) in body.bytes().take(64).enumerate() {
                        let (file, rank) = (i / 8, i % 8);
                        occ[rank * 8 + file] = c == b'1';
                    }
                    if self.occupied != Some(occ) {
                        self.occupied = Some(occ);
                        events.extend(self.position());
                    }
                }
                // One square: "e2u" lifted, "e2d" put down.
                "0" if body.len() >= 3 => {
                    let b = body.as_bytes();
                    let (f, r) = (b[0].to_ascii_lowercase().wrapping_sub(b'a') as usize, b[1].wrapping_sub(b'1') as usize);
                    if f < 8 && r < 8 {
                        match self.occupied.as_mut() {
                            Some(occ) => {
                                occ[r * 8 + f] = b[2].to_ascii_lowercase() == b'd';
                                events.extend(self.position());
                            }
                            None => events.push(Event::Request(vec![msg("30", "R")])),
                        }
                    }
                }
                "22" => {
                    if let Ok(v) = body.trim().parse::<f32>() {
                        events.push(Event::Battery { percent: v.clamp(0.0, 100.0) as u8, charging: None });
                    }
                }
                _ => {}
            }
        }
        events
    }
    fn leds(&mut self, squares: &[usize]) -> Vec<Out> {
        let body: String = squares.iter().filter(|s| **s < 64).map(|&s| name(s)).collect();
        vec![msg("25", &body)]
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::board::square_index;

    #[test]
    fn commands() {
        let mut d = SquareOff::default();
        assert_eq!(d.init()[1].data, b"30#R*".to_vec());
        let cmd = d.leds(&[square_index("e2").unwrap(), square_index("e4").unwrap()]);
        assert_eq!(cmd[0].data, b"25#e2e4*".to_vec());
    }

    #[test]
    fn board_and_updates() {
        let mut d = SquareOff::default();
        // each file: ranks 1,2 and 7,8 occupied
        let board = "11000011".repeat(8);
        let wire = format!("30#{board}*");
        assert!(d.on_data(None, &wire.as_bytes()[..10]).is_empty());
        let ev = d.on_data(None, &wire.as_bytes()[10..]);
        let Event::Position(p) = &ev[0] else { panic!("no position") };
        assert_eq!(p.placement(), "????????/????????/8/8/8/8/????????/????????");

        let ev = d.on_data(None, b"0#e2u*0#e4d*22#87.5*");
        assert_eq!(ev.len(), 3);
        let Event::Position(p) = &ev[1] else { panic!("no position") };
        assert_eq!(p.placement(), "????????/????????/8/8/4?3/8/????1???/????????");
        assert_eq!(ev[2], Event::Battery { percent: 87, charging: None });
    }
}
