mod board;
mod drivers;
mod manager;

use manager::{FoundBoard, Manager, Snapshot};
use tauri::{Manager as _, State, WebviewUrl, WebviewWindowBuilder};

/// Bridge script injected into chess sites (built by `npm run build:inject`).
const SITE_BRIDGE: &str = include_str!("../../dist-inject/bridge.js");

#[tauri::command]
async fn scan_boards(m: State<'_, Manager>, millis: Option<u64>) -> Result<Vec<FoundBoard>, String> {
    m.scan(millis.unwrap_or(4000)).await
}

#[tauri::command]
async fn connect_board(m: State<'_, Manager>, address: String, name: String, driver: String) -> Result<(), String> {
    #[cfg(desktop)]
    if address.starts_with(manager::USB_PREFIX) {
        return m.connect_usb(address, name).await;
    }
    m.connect_ble(address, name, driver).await
}

#[tauri::command]
fn serial_ports(m: State<'_, Manager>) -> Vec<String> {
    #[cfg(desktop)]
    return m.serial_ports();
    #[cfg(not(desktop))]
    {
        let _ = m;
        vec![]
    }
}

#[tauri::command]
async fn connect_serial(m: State<'_, Manager>, port: String, driver: String) -> Result<(), String> {
    #[cfg(desktop)]
    return m.connect_serial(port, driver).await;
    #[cfg(not(desktop))]
    {
        let _ = (m, port, driver);
        Err("USB serial boards are only supported on desktop for now".into())
    }
}

#[tauri::command]
fn connect_virtual(m: State<'_, Manager>) {
    m.connect_virtual()
}

#[tauri::command]
fn virtual_set(m: State<'_, Manager>, placement: String) -> Result<(), String> {
    m.virtual_set(&placement)
}

#[tauri::command]
async fn disconnect_board(m: State<'_, Manager>) -> Result<(), String> {
    m.disconnect().await;
    Ok(())
}

#[tauri::command]
fn board_state(m: State<'_, Manager>) -> Snapshot {
    m.snapshot()
}

#[tauri::command]
async fn set_leds(m: State<'_, Manager>, squares: Vec<String>) -> Result<(), String> {
    m.set_leds(squares).await
}

#[tauri::command]
fn set_move_delay(m: State<'_, Manager>, millis: u32) {
    m.set_move_delay(millis);
}

#[tauri::command]
fn board_diagnostics(m: State<'_, Manager>) -> String {
    m.diagnostics()
}

/// Sites the app may open in its own window. Anything else is refused.
fn site_url(site: &str) -> Option<&'static str> {
    Some(match site {
        "chesscom" => "https://www.chess.com/play/online",
        "chesscom-computer" => "https://www.chess.com/play/computer",
        "chesscom-login" => "https://www.chess.com/login",
        _ => return None,
    })
}

struct Home(tauri::Url);

#[tauri::command]
fn open_site(app: tauri::AppHandle, site: String) -> Result<(), String> {
    let url = site_url(&site).ok_or("unknown site")?;
    #[allow(unused_mut)]
    let mut w = app.get_webview_window("main").ok_or("no window")?;
    w.navigate(url.parse().unwrap()).map_err(|e| e.to_string())
}

#[tauri::command]
fn go_home(app: tauri::AppHandle, home: State<'_, Home>) -> Result<(), String> {
    #[allow(unused_mut)]
    let mut w = app.get_webview_window("main").ok_or("no window")?;
    w.navigate(home.0.clone()).map_err(|e| e.to_string())
}

#[tauri::command]
fn list_drivers() -> Vec<drivers::DriverInfo> {
    drivers::DRIVERS.to_vec()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_blec::init())
        .setup(|app| {
            // Chessnut position packets are 38 bytes; Android's default MTU only carries 20.
            #[cfg(target_os = "android")]
            tauri_plugin_blec::Handler::set_android_mtu_request(185);
            app.manage(Manager::new(app.handle().clone()));
            let home: tauri::Url = match (tauri::is_dev(), app.config().build.dev_url.clone()) {
                (true, Some(dev)) => dev,
                _ if cfg!(any(windows, target_os = "android")) => "http://tauri.localhost/".parse().unwrap(),
                _ => "tauri://localhost/".parse().unwrap(),
            };
            // The bridge needs the way home on pages that may not call into the app.
            let bridge = format!("window.__BOARDLINK_HOME__={:?};{SITE_BRIDGE}", home.as_str());
            let mut b = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .initialization_script(bridge);
            #[cfg(desktop)]
            {
                b = b.title("Boardlink").inner_size(1100.0, 760.0).min_inner_size(360.0, 560.0);
            }
            b.build()?;
            app.manage(Home(home));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            scan_boards,
            set_move_delay,
            board_diagnostics,
            connect_board,
            serial_ports,
            connect_serial,
            connect_virtual,
            virtual_set,
            disconnect_board,
            board_state,
            set_leds,
            list_drivers,
            open_site,
            go_home
        ])
        .run(tauri::generate_context!())
        .expect("error while running Boardlink");
}
