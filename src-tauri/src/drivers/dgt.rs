//! DGT e-Board protocol (USB / Bluetooth serial boards). See docs/protocols/dgt.md.
//! EXPERIMENTAL: untested on hardware. Classic e-Boards have no LEDs.

use crate::board::{Caps, Driver, Event, LedKind, Out, Position};
use uuid::Uuid;

const SEND_BRD: u8 = 0x42;
const SEND_UPDATE_NICE: u8 = 0x4B;
const SEND_BATTERY: u8 = 0x4C;
const SEND_VERSION: u8 = 0x4D;

const MSG_BOARD_DUMP: u8 = 0x86;
const MSG_FIELD_UPDATE: u8 = 0x8E;
const MSG_VERSION: u8 = 0x93;
const MSG_BATTERY: u8 = 0xA0;

/// Piece code -> FEN letter.
const PIECES: [Option<char>; 13] = [
    None,
    Some('P'),
    Some('R'),
    Some('N'),
    Some('B'),
    Some('K'),
    Some('Q'),
    Some('p'),
    Some('r'),
    Some('n'),
    Some('b'),
    Some('k'),
    Some('q'),
];

#[derive(Default)]
pub struct Dgt {
    buf: Vec<u8>,
    last: Option<Position>,
}

fn out(b: u8) -> Out {
    Out { ch: None, data: vec![b] }
}

impl Driver for Dgt {
    fn caps(&self) -> Caps {
        Caps { piece_recognition: true, leds: LedKind::None, moves_pieces: false, battery: true, experimental: true }
    }
    fn init(&mut self) -> Vec<Out> {
        vec![out(SEND_UPDATE_NICE), out(SEND_VERSION), out(SEND_BRD), out(SEND_BATTERY)]
    }
    fn poll(&mut self) -> Vec<Out> {
        vec![out(SEND_BRD)]
    }
    fn on_data(&mut self, _ch: Option<Uuid>, data: &[u8]) -> Vec<Event> {
        self.buf.extend_from_slice(data);
        let mut events = vec![];
        loop {
            // Message ids have bit 7 set, every other byte has it clear.
            while self.buf.first().is_some_and(|b| b & 0x80 == 0) {
                self.buf.remove(0);
            }
            if self.buf.len() < 3 {
                break;
            }
            let len = ((self.buf[1] as usize) << 7) + self.buf[2] as usize;
            if self.buf[1] & 0x80 != 0 || self.buf[2] & 0x80 != 0 || len < 3 {
                self.buf.remove(0);
                continue;
            }
            if self.buf.len() < len {
                break;
            }
            let msg: Vec<u8> = self.buf.drain(..len).collect();
            let payload = &msg[3..];
            match msg[0] {
                MSG_BOARD_DUMP if payload.len() == 64 => {
                    let mut p = Position::default();
                    for (i, code) in payload.iter().enumerate() {
                        // byte 0 = a8 ... byte 63 = h1
                        let idx = (7 - i / 8) * 8 + i % 8;
                        p.0[idx] = PIECES.get((*code & 0x0F) as usize).copied().flatten();
                    }
                    if self.last != Some(p) {
                        self.last = Some(p);
                        events.push(Event::Position(p));
                    }
                }
                MSG_FIELD_UPDATE => events.push(Event::Request(vec![out(SEND_BRD)])),
                MSG_VERSION if payload.len() >= 2 => {
                    events.push(Event::Info(format!("DGT firmware {}.{}", payload[0], payload[1])))
                }
                MSG_BATTERY if !payload.is_empty() => {
                    events.push(Event::Battery { percent: payload[0].min(100), charging: None })
                }
                _ => {}
            }
        }
        events
    }
    fn leds(&mut self, _squares: &[usize]) -> Vec<Out> {
        vec![]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dump(codes: [u8; 64]) -> Vec<u8> {
        let mut m = vec![MSG_BOARD_DUMP, 0, 67];
        m.extend_from_slice(&codes);
        m
    }

    #[test]
    fn parses_board_dump_split_across_reads() {
        let mut c = [0u8; 64];
        let back = [2u8, 3, 4, 6, 5, 4, 3, 2]; // R N B Q K B N R (white codes)
        for f in 0..8 {
            c[f] = back[f] + 6; // rank 8: black
            c[8 + f] = 7;
            c[48 + f] = 1;
            c[56 + f] = back[f];
        }
        let wire = dump(c);
        let mut d = Dgt::default();
        assert!(d.on_data(None, &wire[..20]).is_empty());
        assert_eq!(d.on_data(None, &wire[20..]), vec![Event::Position(Position::start())]);
    }

    #[test]
    fn field_update_requests_board() {
        let mut d = Dgt::default();
        let ev = d.on_data(None, &[MSG_FIELD_UPDATE, 0, 5, 12, 1]);
        assert_eq!(ev, vec![Event::Request(vec![out(SEND_BRD)])]);
    }
}
