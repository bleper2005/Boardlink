//! Driver registry: which board families exist and how to recognise them.

pub mod certabo;
pub mod chessnut;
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
        "dgt" => Some(Box::new(dgt::Dgt::default())),
        "certabo" => Some(Box::new(certabo::Certabo::default())),
        "millennium" => Some(Box::new(millennium::Millennium::default())),
        _ => None,
    }
}
