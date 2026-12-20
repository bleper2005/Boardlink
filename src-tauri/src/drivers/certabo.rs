//! Certabo boards (USB serial, 38400 8N1). See docs/protocols/certabo.md.
//! EXPERIMENTAL: untested on hardware.
//!
//! The board streams text lines of 320 numbers: 5 RFID bytes for each of the 64 squares,
//! a8 first. Pieces are told apart by their tag ids, which this driver learns the first time
//! it sees the starting position.

use crate::board::{Caps, Driver, Event, LedKind, Out, Position};
use std::collections::HashMap;
use uuid::Uuid;

type Tag = [u8; 5];

#[derive(Default)]
pub struct Certabo {
    line: Vec<u8>,
    prev: Option<[Tag; 64]>,
    known: HashMap<Tag, char>,
    last: Option<Position>,
    told: bool,
}

fn is_empty(t: &Tag) -> bool {
    t.iter().filter(|b| **b == 0).count() > 2
}

/// Square index (a1 = 0) for Certabo cell i (0 = a8, row-major from rank 8).
fn cell_to_index(i: usize) -> usize {
    (7 - i / 8) * 8 + i % 8
}

fn parse_line(line: &[u8]) -> Option<[Tag; 64]> {
    let text: String = line.iter().map(|b| if b.is_ascii_digit() { *b as char } else { ' ' }).collect();
    let nums: Vec<u8> = text.split_whitespace().map(|n| n.parse::<u8>()).collect::<Result<_, _>>().ok()?;
    if nums.len() != 320 {
        return None;
    }
    let mut cells = [[0u8; 5]; 64];
    for (i, c) in cells.iter_mut().enumerate() {
        c.copy_from_slice(&nums[i * 5..i * 5 + 5]);
    }
    Some(cells)
}

impl Certabo {
    fn try_calibrate(&mut self, cells: &[Tag; 64]) -> bool {
        let start = Position::start();
        for (i, tag) in cells.iter().enumerate() {
            if is_empty(tag) != start.0[cell_to_index(i)].is_none() {
                return false;
            }
        }
        self.known.clear();
        for (i, tag) in cells.iter().enumerate() {
            if let Some(p) = start.0[cell_to_index(i)] {
                self.known.insert(*tag, p);
            }
        }
        true
    }

    fn frame(&mut self, cells: [Tag; 64]) -> Vec<Event> {
        // Only trust a reading that arrives twice in a row.
        let stable = self.prev == Some(cells);
        self.prev = Some(cells);
        if !stable {
            return vec![];
        }
        let mut events = vec![];
        if self.known.is_empty() {
            if self.try_calibrate(&cells) {
                events.push(Event::Info("Pieces learned. Ready to play.".into()));
            } else if !self.told {
                self.told = true;
                events.push(Event::Info("Set up the starting position so the board can learn its pieces.".into()));
            }
        }
        let mut p = Position::default();
        for (i, tag) in cells.iter().enumerate() {
            if !is_empty(tag) {
                p.0[cell_to_index(i)] = Some(self.known.get(tag).copied().unwrap_or('?'));
            }
        }
        if self.last != Some(p) {
            self.last = Some(p);
            events.push(Event::Position(p));
        }
        events
    }
}

impl Driver for Certabo {
    fn caps(&self) -> Caps {
        Caps { piece_recognition: true, leds: LedKind::PerSquare, moves_pieces: false, battery: false, experimental: true }
    }
    fn baud(&self) -> u32 {
        38400
    }
    fn init(&mut self) -> Vec<Out> {
        vec![Out { ch: None, data: vec![0; 8] }]
    }
    fn on_data(&mut self, _ch: Option<Uuid>, data: &[u8]) -> Vec<Event> {
        let mut events = vec![];
        for &b in data {
            if b == b'\n' {
                let line = std::mem::take(&mut self.line);
                if let Some(cells) = parse_line(&line) {
                    events.extend(self.frame(cells));
                }
            } else if self.line.len() < 4096 {
                self.line.push(b);
            }
        }
        events
    }
    fn leds(&mut self, squares: &[usize]) -> Vec<Out> {
        // One byte per rank, rank 8 first; bit 0 = a-file.
        let mut out = vec![0u8; 8];
        for &s in squares.iter().filter(|s| **s < 64) {
            out[7 - s / 8] |= 1 << (s % 8);
        }
        vec![Out { ch: None, data: out }]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn line(cells: &[Tag; 64]) -> Vec<u8> {
        let mut s = String::from(":");
        for c in cells {
            for b in c {
                s.push_str(&format!("{b} "));
            }
        }
        s.push_str("\r\n");
        s.into_bytes()
    }

    fn start_cells() -> [Tag; 64] {
        let mut cells = [[0u8; 5]; 64];
        for (i, c) in cells.iter_mut().enumerate() {
            if !(16..48).contains(&i) {
                *c = [1, 2, 3, 4, i as u8 + 1];
            }
        }
        cells
    }

    #[test]
    fn learns_pieces_from_start_and_tracks_a_move() {
        let mut d = Certabo::default();
        let cells = start_cells();
        assert!(d.on_data(None, &line(&cells)).is_empty());
        let ev = d.on_data(None, &line(&cells));
        assert!(ev.contains(&Event::Position(Position::start())));

        // e2 (cell 52) -> e4 (cell 36)
        let mut moved = cells;
        moved[36] = moved[52];
        moved[52] = [0; 5];
        d.on_data(None, &line(&moved));
        let ev = d.on_data(None, &line(&moved));
        let want = Position::from_placement("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR").unwrap();
        assert_eq!(ev, vec![Event::Position(want)]);
    }

    #[test]
    fn led_bytes() {
        let mut d = Certabo::default();
        // a1 and h8
        assert_eq!(d.leds(&[0, 63])[0].data, vec![0x80, 0, 0, 0, 0, 0, 0, 0x01]);
    }
}
