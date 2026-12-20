fn main() {
    // Declare app commands so capabilities can grant them one by one
    // (chess sites only get the few the bridge needs).
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "scan_boards",
            "connect_board",
            "serial_ports",
            "connect_serial",
            "connect_virtual",
            "virtual_set",
            "disconnect_board",
            "board_state",
            "set_leds",
            "set_move_delay",
            "board_diagnostics",
            "list_drivers",
            "open_site",
            "go_home",
        ]),
    ))
    .expect("tauri build failed");
}
