//! DGT Pegasus (Bluetooth LE, Nordic UART). The board senses which squares are occupied but
//! not which piece is on them. See docs/protocols/pegasus.md.
//! EXPERIMENTAL: written from community protocol notes, untested on hardware.

use crate::board::{Caps, Driver, Event, LedKind, Out, Position};
use uuid::{uuid, Uuid};

pub const WRITE: Uuid = uuid!("6e400002-b5a3-f393-e0a9-e50e24dcca9e");
pub const NOTIFY: Uuid = uuid!("6e400003-b5a3-f393-e0a9-e50e24dcca9e");

/// Sent once after connecting; until then the board reports nothing useful and its lights stay off.
const DEVELOPER_KEY: [u8; 9] = [0x63, 0x07, 0xBE, 0xF5, 0xAE, 0xDD, 0xA9, 0x5F, 0x00];
const LEDS_OFF: [u8; 4] = [0x60, 0x02, 0x00, 0x00];

const MSG_BOARD: u8 = 0x86;
const MSG_FIELD: u8 = 0x8E;
const MSG_BATTERY: u8 = 0xA0;

pub fn matches_name(name: &str) -> bool {
    name.to_ascii_uppercase().contains("PEGASUS")
}

fn out(data: &[u8]) -> Out {
    Out { ch: Some(WRITE), data: data.to_vec() }
}

/// Board field (0 = a8, 7 = h8, 63 = h1) -> our index (a1 = 0).
fn from_field(field: usize) -> usize {
    (7 - field / 8) * 8 + field % 8
}

#[derive(Default)]
pub struct Pegasus {
    buf: Vec<u8>,
    occupied: Option<[bool; 64]>,
}

impl Pegasus {
    fn position(&self) -> Option<Event> {
        let occ = self.occupied?;
        let mut p = Position::default();
        for (i, &on) in occ.iter().enumerate() {
            p.0[i] = on.then_some('?');
        }
        Some(Event::Position(p))
    }
}

impl Driver for Pegasus {
    fn caps(&self) -> Caps {
        Caps { piece_recognition: false, leds: LedKind::PerSquare, moves_pieces: false, battery: true, experimental: true }
    }
    fn notify_chars(&self) -> Vec<Uuid> {
        vec![NOTIFY]
    }
    fn init(&mut self) -> Vec<Out> {
        vec![
            out(&DEVELOPER_KEY),
            out(b"@"), // reset
            out(&LEDS_OFF),
            out(b"D"), // report every lift and placement
            out(b"B"), // full board
            out(b"L"), // battery
        ]
    }
    fn poll(&mut self) -> Vec<Out> {
        vec![out(b"L")]
    }
    fn on_data(&mut self, _ch: Option<Uuid>, data: &[u8]) -> Vec<Event> {
        self.buf.extend_from_slice(data);
        let mut events = vec![];
        loop {
            // Every message is: type (high bit set), 0x00, total length, payload.
            while self.buf.first().is_some_and(|b| b & 0x80 == 0) {
                self.buf.remove(0);
            }
            if self.buf.len() < 3 {
                break;
            }
            let len = ((self.buf[1] as usize) << 7) | self.buf[2] as usize;
            if len < 3 || len > 300 {
                self.buf.remove(0);
                continue;
            }
            if self.buf.len() < len {
                break;
            }
            let msg: Vec<u8> = self.buf.drain(..len).collect();
            let body = &msg[3..];
            match msg[0] {
                MSG_BOARD if body.len() >= 64 => {
                    let mut occ = [false; 64];
                    for (field, &b) in body[..64].iter().enumerate() {
                        occ[from_field(field)] = b != 0;
                    }
                    if self.occupied != Some(occ) {
                        self.occupied = Some(occ);
                        events.extend(self.position());
                    }
                }
                MSG_FIELD if body.len() >= 2 && body[0] < 64 => match self.occupied.as_mut() {
                    Some(occ) => {
                        occ[from_field(body[0] as usize)] = body[1] != 0;
                        events.extend(self.position());
                    }
                    // A change before the first full board: ask for the board.
                    None => events.push(Event::Request(vec![out(b"B")])),
                },
                MSG_BATTERY if body.len() >= 9 => {
                    // The board reports at most 88 when full.
                    let percent = (body[0] as u32 * 114 / 100).min(100) as u8;
                    events.push(Event::Battery { percent, charging: Some(body[8] == 1) });
                }
                _ => {}
            }
        }
        events
    }
    fn leds(&mut self, squares: &[usize]) -> Vec<Out> {
        let fields: Vec<u8> = squares.iter().filter(|s| **s < 64).map(|&s| ((7 - s / 8) * 8 + s % 8) as u8).collect();
        if fields.is_empty() {
            return vec![out(&LEDS_OFF)];
        }
        // 0x60, length, 5 = on, speed, 0 = keep pulsing, intensity, fields..., 0
        let mut msg = vec![0x60, (fields.len() + 5) as u8, 0x05, 0x03, 0x00, 0x02];
        msg.extend(fields);
        msg.push(0x00);
        vec![out(&msg)]
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::board::square_index;

    #[test]
    fn led_command_matches_reference() {
        // Protocol notes: showing a8 -> a7 is 96, 7, 5, speed, 0, intensity, 0, 8, 0
        let mut d = Pegasus::default();
        let a8 = square_index("a8").unwrap();
        let a7 = square_index("a7").unwrap();
        let cmd = d.leds(&[a8, a7]);
        assert_eq!(cmd[0].data, vec![0x60, 7, 5, 3, 0, 2, 0, 8, 0]);
        assert_eq!(d.leds(&[])[0].data, vec![0x60, 2, 0, 0]);
    }

    #[test]
    fn board_dump_then_field_updates() {
        let mut d = Pegasus::default();
        let mut dump = vec![0x86, 0x00, 67];
        for field in 0..64 {
            dump.push(u8::from(field < 16 || field >= 48));
        }
        // split across two notifications
        assert!(d.on_data(None, &dump[..20]).is_empty());
        let ev = d.on_data(None, &dump[20..]);
        let Event::Position(p) = &ev[0] else { panic!("no position") };
        assert_eq!(p.placement(), "????????/????????/8/8/8/8/????????/????????");

        // lift e2 (field 52), place on e4 (field 36)
        d.on_data(None, &[0x8E, 0x00, 0x05, 52, 0]);
        let ev = d.on_data(None, &[0x8E, 0x00, 0x05, 36, 1]);
        let Event::Position(p) = &ev[0] else { panic!("no position") };
        assert_eq!(p.placement(), "????????/????????/8/8/4?3/8/????1???/????????");
    }

    #[test]
    fn battery() {
        let mut d = Pegasus::default();
        let ev = d.on_data(None, &[0xA0, 0x00, 12, 88, 0, 0, 0, 0, 0, 0, 0, 1]);
        assert_eq!(ev, vec![Event::Battery { percent: 100, charging: Some(true) }]);
    }
}
