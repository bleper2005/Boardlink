//! Driver registry: which board families exist and how to recognise them.

pub mod certabo;
pub mod chessnut;
pub mod chessup;
pub mod dgt;
pub mod millennium;
pub mod pegasus;
pub mod squareoff;

use crate::board::Driver;
use serde::Serialize;

#[derive(Clone, Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct DriverInfo {
    pub id: &'static str,
    pub name: &'static str,
    pub transport: &'static str,
    pub experimental: bool,
}

pub const DRIVERS: &[DriverInfo] = &[
    DriverInfo { id: "chessnut", name: "Chessnut Air / Air+ / Pro / Go", transport: "ble", experimental: false },
    DriverInfo { id: "chessnut-move", name: "Chessnut Move", transport: "ble", experimental: true },
    DriverInfo { id: "pegasus", name: "DGT Pegasus", transport: "ble", experimental: true },
    DriverInfo { id: "squareoff", name: "Square Off Pro", transport: "ble", experimental: true },
    DriverInfo { id: "chessup", name: "ChessUp / ChessUp 2", transport: "ble", experimental: true },
    DriverInfo { id: "dgt", name: "DGT e-Board (USB / Bluetooth serial)", transport: "serial", experimental: true },
    DriverInfo { id: "certabo", name: "Certabo", transport: "serial", experimental: true },
    DriverInfo { id: "millennium", name: "Millennium (ChessLink: eONE, Exclusive, Supreme, King Performance)", transport: "ble", experimental: true },
];

/// Pick a BLE driver from the advertised device name.
pub fn ble_driver_for_name(name: &str) -> Option<&'static str> {
    if chessnut::matches_move_name(name) {
        Some("chessnut-move")
    } else if chessnut::matches_name(name) {
        Some("chessnut")
    } else if millennium::matches_name(name) {
        Some("millennium")
    } else if pegasus::matches_name(name) {
        Some("pegasus")
    } else if chessup::matches_name(name) {
        Some("chessup")
    } else if squareoff::matches_name(name) {
        Some("squareoff")
    } else {
        None
    }
}

pub fn make(id: &str) -> Option<Box<dyn Driver>> {
    match id {
        "chessnut" => Some(Box::new(chessnut::Chessnut::default())),
        "chessnut-move" => Some(Box::new(chessnut::Chessnut::moving())),
        "pegasus" => Some(Box::new(pegasus::Pegasus::default())),
        "squareoff" => Some(Box::new(squareoff::SquareOff::default())),
        "chessup" => Some(Box::new(chessup::ChessUp::default())),
        "dgt" => Some(Box::new(dgt::Dgt::default())),
        "certabo" => Some(Box::new(certabo::Certabo::default())),
        "millennium" => Some(Box::new(millennium::Millennium::default())),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Small deterministic generator, so the test needs no extra crate.
    struct Rng(u64);
    impl Rng {
        fn next(&mut self) -> u64 {
            self.0 ^= self.0 << 13;
            self.0 ^= self.0 >> 7;
            self.0 ^= self.0 << 17;
            self.0
        }
    }

    /// Whatever a board (or radio noise) sends, a driver must never panic: a panic would
    /// take the connection down. Feeds every driver random and truncated data.
    #[test]
    fn drivers_survive_garbage() {
        let mut rng = Rng(0x9E37_79B9_7F4A_7C15);
        for info in DRIVERS {
            let mut d = make(info.id).expect("registered driver");
            let mut channels: Vec<Option<uuid::Uuid>> = d.notify_chars().into_iter().map(Some).collect();
            channels.push(None);
            channels.push(Some(uuid::Uuid::nil()));
            let init = d.init();
            let _ = d.poll();
            // Real commands echoed back, cut at every length.
            for out in &init {
                for n in 0..=out.data.len() {
                    for ch in &channels {
                        let _ = d.on_data(*ch, &out.data[..n]);
                    }
                }
            }
            for round in 0..4000 {
                let len = (rng.next() % 140) as usize;
                let mut data: Vec<u8> = (0..len).map(|_| rng.next() as u8).collect();
                // Half the time, start with bytes real packets start with.
                if round % 2 == 0 && !data.is_empty() {
                    const HEADS: [u8; 16] = [0x01, 0x24, 0x2A, 0x41, 0x86, 0x8E, 0xA0, 0x93, b's', b'#', b':', b'0', 0xFD, 0x67, 0xA3, 0xB2];
                    data[0] = HEADS[(rng.next() % 16) as usize];
                }
                let ch = channels[(rng.next() % channels.len() as u64) as usize];
                let _ = d.on_data(ch, &data);
                if round % 97 == 0 {
                    let squares: Vec<usize> = (0..(rng.next() % 70)).map(|_| (rng.next() % 80) as usize).collect();
                    let _ = d.leds(&squares);
                }
            }
            let _ = d.leds(&[]);
            let _ = d.leds(&(0..64).collect::<Vec<_>>());
        }
    }

    #[test]
    fn names_pick_one_driver() {
        assert_eq!(ble_driver_for_name("Chessnut Go"), Some("chessnut"));
        assert_eq!(ble_driver_for_name("Chessnut Air+"), Some("chessnut"));
        assert_eq!(ble_driver_for_name("Chessnut Move"), Some("chessnut-move"));
        assert_eq!(ble_driver_for_name("ChessUp 2"), Some("chessup"));
        assert_eq!(ble_driver_for_name("Someone's headphones"), None);
        for id in DRIVERS.iter().map(|d| d.id) {
            assert!(make(id).is_some(), "{id} is listed but cannot be created");
        }
    }
}
