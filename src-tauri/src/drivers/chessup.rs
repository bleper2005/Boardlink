//! ChessUp (Bryght Labs), Bluetooth LE over Nordic UART. See docs/protocols/chessup.md.
//! The board keeps its own game and lights; Boardlink only reads which squares are occupied.
//! EXPERIMENTAL: written from the open-source chessupdriver project, untested on hardware.

use crate::board::{Caps, Driver, Event, LedKind, Out, Position};
use uuid::{uuid, Uuid};

pub const WRITE: Uuid = uuid!("6e400002-b5a3-f393-e0a9-e50e24dcca9e");
pub const NOTIFY: Uuid = uuid!("6e400003-b5a3-f393-e0a9-e50e24dcca9e");

const ENABLE_RAW_STREAM: u8 = 0x50;
const REQUEST_POSITION: u8 = 0x67;
const MOVE_ACK: u8 = 0x21;
/// Code for an empty square in a position message.
const EMPTY: u8 = 64;

pub fn matches_name(name: &str) -> bool {
    name.to_ascii_uppercase().replace([' ', '-', '_'], "").contains("CHESSUP")
}

fn out(data: &[u8]) -> Out {
    Out { ch: Some(WRITE), data: data.to_vec() }
}

/// Total length of the message that starts with these bytes; None = need more bytes;
/// Some(0) = not the start of a message.
fn message_len(buf: &[u8]) -> Option<usize> {
    Some(match buf[0] {
        0xFD => match buf.get(1) {
            None => return None,
            Some(0xFD) => 10,
            Some(_) => 0,
        },
        0xA3 => match buf.get(1) {
            None => return None,
            Some(0x35) => 6,
            Some(_) => 0,
        },
        0x67 => 73,
        0xB2 => 17,
        0xB8 => 3,
        0x33 | 0xB0 => 2,
        0x22 | 0x23 | 0xB1 | 0xBB => 1,
        _ => 0,
    })
}

#[derive(Default)]
pub struct ChessUp {
    buf: Vec<u8>,
    occupied: Option<[bool; 64]>,
    /// The sensor stream has reported; it is more current than the board's game position.
    raw_seen: bool,
}

impl ChessUp {
    fn set(&mut self, occ: [bool; 64], events: &mut Vec<Event>) {
        if self.occupied == Some(occ) {
            return;
        }
        self.occupied = Some(occ);
        let mut p = Position::default();
        for (i, &on) in occ.iter().enumerate() {
            p.0[i] = on.then_some('?');
        }
        events.push(Event::Position(p));
    }
}

impl Driver for ChessUp {
    fn caps(&self) -> Caps {
        Caps { piece_recognition: false, leds: LedKind::None, moves_pieces: false, battery: false, experimental: true }
    }
    fn notify_chars(&self) -> Vec<Uuid> {
        vec![NOTIFY]
    }
    fn init(&mut self) -> Vec<Out> {
        vec![out(&[ENABLE_RAW_STREAM]), out(&[REQUEST_POSITION])]
    }
    fn on_data(&mut self, _ch: Option<Uuid>, data: &[u8]) -> Vec<Event> {
        self.buf.extend_from_slice(data);
        let mut events = vec![];
        while !self.buf.is_empty() {
            let len = match message_len(&self.buf) {
                None => break,
                Some(0) => {
                    self.buf.remove(0);
                    continue;
                }
                Some(n) => n,
            };
            if self.buf.len() < len {
                break;
            }
            let msg: Vec<u8> = self.buf.drain(..len).collect();
            match msg[0] {
                // Sensor state: one byte per rank from rank 8 down, a-file in the lowest bit.
                0xFD => {
                    let mut occ = [false; 64];
                    for (k, byte) in msg[2..10].iter().enumerate() {
                        for file in 0..8 {
                            occ[(7 - k) * 8 + file] = byte >> file & 1 == 1;
                        }
                    }
                    self.raw_seen = true;
                    self.set(occ, &mut events);
                }
                // The board's own game position (a1 first). Only used until the sensors report.
                0x67 if !self.raw_seen => {
                    let mut occ = [false; 64];
                    for (i, &code) in msg[1..65].iter().enumerate() {
                        occ[i] = code != EMPTY;
                    }
                    self.set(occ, &mut events);
                }
                // The board waits for an answer to every move it reports.
                0xA3 => events.push(Event::Request(vec![out(&[MOVE_ACK])])),
                _ => {}
            }
        }
        // Never let a stream of unknown bytes pile up.
        if self.buf.len() > 512 {
            self.buf.clear();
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

    #[test]
    fn raw_stream_maps_squares() {
        let mut d = ChessUp::default();
        // Start position: ranks 8, 7, 2, 1 full.
        let start = [0xFD, 0xFD, 0xFF, 0xFF, 0, 0, 0, 0, 0xFF, 0xFF];
        assert!(d.on_data(None, &start[..4]).is_empty());
        let ev = d.on_data(None, &start[4..]);
        let Event::Position(p) = &ev[0] else { panic!("no position") };
        assert_eq!(p.placement(), "????????/????????/8/8/8/8/????????/????????");
        // e2 lifted and put on e4: rank 2 loses bit 4, rank 4 gains it.
        let ev = d.on_data(None, &[0xFD, 0xFD, 0xFF, 0xFF, 0, 0, 0x10, 0, 0xEF, 0xFF]);
        let Event::Position(p) = &ev[0] else { panic!("no position") };
        assert_eq!(p.placement(), "????????/????????/8/8/4?3/8/????1???/????????");
    }

    #[test]
    fn game_position_is_a_fallback_and_moves_are_acknowledged() {
        let mut d = ChessUp::default();
        let mut msg = vec![0x67];
        msg.extend((0..64).map(|i| if i < 16 { 0 } else { EMPTY }));
        msg.extend([0u8; 8]);
        let ev = d.on_data(None, &msg);
        let Event::Position(p) = &ev[0] else { panic!("no position") };
        assert_eq!(p.placement(), "8/8/8/8/8/8/????????/????????");
        let ev = d.on_data(None, &[0xA3, 0x35, 4, 1, 4, 3]);
        assert_eq!(ev, vec![Event::Request(vec![out(&[MOVE_ACK])])]);
    }
}
