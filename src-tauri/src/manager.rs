//! Owns the current board connection (BLE or virtual) and publishes its state to every webview.

use crate::board::{square_index, Caps, Driver, Event, LedKind, Out, Position};
use crate::drivers;
use serde::Serialize;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter};
use tauri_plugin_blec::models::{ScanFilter, WriteType};
use tauri_plugin_blec::OnDisconnectHandler;

#[derive(Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    /// "none" | "connecting" | "connected"
    pub status: String,
    pub kind: String,
    pub driver: Option<String>,
    pub name: Option<String>,
    pub caps: Option<Caps>,
    /// FEN placement of what is physically on the board.
    pub placement: Option<String>,
    pub battery: Option<u8>,
    pub charging: Option<bool>,
    pub info: Option<String>,
    pub leds: Vec<String>,
    /// How long a position must hold still before it counts as a move (a user setting,
    /// kept here so the chess-site bridge uses the same value).
    pub move_delay_ms: u32,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FoundBoard {
    pub address: String,
    pub name: String,
    pub driver: Option<String>,
    pub rssi: Option<i16>,
}

struct Started(std::time::Instant);
impl Default for Started {
    fn default() -> Self {
        Started(std::time::Instant::now())
    }
}
impl Started {
    fn elapsed(&self) -> std::time::Duration {
        self.0.elapsed()
    }
}

#[derive(Default)]
struct Inner {
    snap: Snapshot,
    driver: Option<Box<dyn Driver>>,
    address: Option<String>,
    position: Option<Position>,
    move_delay_ms: u32,
    log: std::collections::VecDeque<String>,
    /// Last received packet per channel, so repeats are not logged again.
    last_rx: Option<Vec<u8>>,
    started: Started,
    /// Bumped on every connect/disconnect so old reader threads stop.
    generation: u64,
    #[cfg(desktop)]
    serial: Option<Arc<Mutex<Box<dyn serialport::SerialPort>>>>,
    #[cfg(desktop)]
    hid: Option<Arc<Mutex<hidapi::HidDevice>>>,
}

/// Chessnut's USB vendor id; the high byte of the product id tells the model.
#[cfg(desktop)]
const CHESSNUT_VID: u16 = 0x2d80;
#[cfg(desktop)]
fn is_chessnut_usb(d: &hidapi::DeviceInfo) -> bool {
    d.vendor_id() == CHESSNUT_VID && (0x80..=0x86).contains(&(d.product_id() >> 8))
}
/// Address prefix that marks a scan result as a USB cable connection.
pub const USB_PREFIX: &str = "usb:";

#[derive(Clone)]
pub struct Manager {
    app: AppHandle,
    inner: Arc<Mutex<Inner>>,
}

fn sq_name(i: usize) -> String {
    format!("{}{}", (b'a' + (i % 8) as u8) as char, i / 8 + 1)
}

fn hex(data: &[u8]) -> String {
    data.iter().take(48).map(|b| format!("{b:02X}")).collect::<Vec<_>>().join(" ")
}

impl Manager {
    /// A panic in one handler must not take the whole connection layer down with it.
    fn lock(&self) -> std::sync::MutexGuard<'_, Inner> {
        self.inner.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// Keeps the last lines of traffic so a user can send them with a bug report.
    fn note(&self, line: String) {
        let mut g = self.lock();
        if g.log.len() >= 80 {
            g.log.pop_front();
        }
        let t = g.started.elapsed().as_millis();
        g.log.push_back(format!("{:>7}.{:03} {line}", t / 1000, t % 1000));
    }

    /// Board type, state and recent traffic, as text for a bug report.
    pub fn diagnostics(&self) -> String {
        let g = self.lock();
        let s = &g.snap;
        let mut out = format!(
            "Boardlink {}\nboard: {} / {} / {}\nstatus: {}\nplacement: {}\nbattery: {:?}\ninfo: {}\n--- traffic (seconds since start) ---\n",
            env!("CARGO_PKG_VERSION"),
            s.name.as_deref().unwrap_or("-"),
            s.driver.as_deref().unwrap_or("-"),
            s.kind,
            s.status,
            s.placement.as_deref().unwrap_or("-"),
            s.battery,
            s.info.as_deref().unwrap_or("-"),
        );
        for l in &g.log {
            out.push_str(l);
            out.push('\n');
        }
        out
    }

    pub fn new(app: AppHandle) -> Self {
        let m = Manager { app, inner: Arc::new(Mutex::new(Inner::default())) };
        m.lock().snap.status = "none".into();
        let poll = m.clone();
        tauri::async_runtime::spawn(async move {
            loop {
                tokio::time::sleep(std::time::Duration::from_secs(20)).await;
                let out = {
                    let mut g = poll.lock();
                    if g.snap.status != "connected" {
                        continue;
                    }
                    g.driver.as_mut().map(|d| d.poll()).unwrap_or_default()
                };
                poll.send(out).await;
            }
        });
        m
    }

    pub fn snapshot(&self) -> Snapshot {
        let g = self.lock();
        let mut s = g.snap.clone();
        s.move_delay_ms = if g.move_delay_ms == 0 { 500 } else { g.move_delay_ms };
        s
    }

    pub fn set_move_delay(&self, millis: u32) {
        self.lock().move_delay_ms = millis.clamp(150, 3000);
    }

    fn publish(&self) {
        let s = self.snapshot();
        let _ = self.app.emit("board-state", s);
    }

    fn apply(&self, events: Vec<Event>) {
        if events.is_empty() {
            return;
        }
        let mut requests = vec![];
        let mut notes: Vec<String> = vec![];
        {
            let mut g = self.lock();
            for e in events {
                match e {
                    Event::Position(p) => {
                        g.position = Some(p);
                        g.snap.placement = Some(p.placement());
                        notes.push(format!("position {}", p.placement()));
                        if g.snap.info.as_deref().is_some_and(|i| i.starts_with("Connected, but")) {
                            g.snap.info = None;
                        }
                    }
                    Event::Battery { percent, charging } => {
                        g.snap.battery = Some(percent);
                        g.snap.charging = charging;
                    }
                    Event::Info(s) => g.snap.info = Some(s),
                    Event::Request(outs) => requests.extend(outs),
                }
            }
        }
        for n in notes {
            self.note(n);
        }
        if !requests.is_empty() {
            let me = self.clone();
            tauri::async_runtime::spawn(async move { me.send(requests).await });
        }
        self.publish();
    }

    async fn send(&self, outs: Vec<Out>) {
        if outs.is_empty() {
            return;
        }
        #[cfg(desktop)]
        {
            let port = self.lock().serial.clone();
            if let Some(port) = port {
                use std::io::Write;
                let mut p = port.lock().unwrap();
                for o in outs.iter().filter(|o| o.ch.is_none()) {
                    self.note(format!("tx {}", hex(&o.data)));
                    if let Err(e) = p.write_all(&o.data).and_then(|_| p.flush()) {
                        log::warn!("serial write failed: {e}");
                    }
                }
                return;
            }
        }
        #[cfg(desktop)]
        {
            let dev = self.lock().hid.clone();
            if let Some(dev) = dev {
                for o in outs.iter().filter(|o| o.ch.is_some()) {
                    self.note(format!("tx {}", hex(&o.data)));
                    let res = dev.lock().unwrap_or_else(|e| e.into_inner()).write(&o.data).map(|_| ());
                    if let Err(e) = res {
                        self.note(format!("usb write failed: {e}"));
                    }
                    // The board drops commands that follow each other too closely.
                    tokio::time::sleep(std::time::Duration::from_millis(200)).await;
                }
                return;
            }
        }
        let Ok(h) = tauri_plugin_blec::get_handler() else { return };
        let addr = self.lock().address.clone();
        let Some(addr) = addr else { return };
        let mut first = true;
        for o in outs {
            if let Some(ch) = o.ch {
                // Boards drop commands that follow each other too closely.
                if !std::mem::take(&mut first) {
                    tokio::time::sleep(std::time::Duration::from_millis(150)).await;
                }
                self.note(format!("tx {}", hex(&o.data)));
                // Boards differ in which kind of write their command characteristic accepts.
                if let Err(e) = h.send_data_to(&addr, ch, None, &o.data, WriteType::WithResponse).await {
                    if let Err(e2) = h.send_data_to(&addr, ch, None, &o.data, WriteType::WithoutResponse).await {
                        log::warn!("write failed: {e}; without response: {e2}");
                        self.note(format!("tx failed: {e}; without response: {e2}"));
                    }
                }
            }
        }
    }

    /// Boards plugged in with a USB cable.
    fn usb_boards(&self) -> Vec<FoundBoard> {
        #[cfg(desktop)]
        {
            let Ok(api) = hidapi::HidApi::new() else { return vec![] };
            let mut seen = std::collections::HashSet::new();
            return api
                .device_list()
                .filter(|d| is_chessnut_usb(d))
                .filter(|d| seen.insert((d.product_id(), d.serial_number().map(String::from))))
                .map(|d| FoundBoard {
                    address: format!("{USB_PREFIX}{:04x}", d.product_id()),
                    name: format!("{} (USB cable)", d.product_string().filter(|s| !s.trim().is_empty()).unwrap_or("Chessnut board")),
                    driver: Some("chessnut".into()),
                    rssi: None,
                })
                .collect();
        }
        #[cfg(not(desktop))]
        vec![]
    }

    /// Bluetooth and USB together. A computer without Bluetooth still finds a cabled board.
    pub async fn scan(&self, millis: u64) -> Result<Vec<FoundBoard>, String> {
        let mut found = self.usb_boards();
        match self.scan_ble(millis).await {
            Ok(ble) => found.extend(ble),
            Err(e) if found.is_empty() => return Err(e),
            Err(e) => self.note(format!("bluetooth scan failed: {e}")),
        }
        Ok(found)
    }

    #[cfg(desktop)]
    pub async fn connect_usb(&self, address: String, name: String) -> Result<(), String> {
        self.disconnect().await;
        let pid = u16::from_str_radix(address.trim_start_matches(USB_PREFIX), 16).map_err(|_| "bad USB address")?;
        let api = hidapi::HidApi::new().map_err(|e| e.to_string())?;
        // A board shows several HID interfaces; the right one is the one that opens and answers.
        let mut opened = None;
        let mut last_err = "The board is not plugged in".to_string();
        for d in api.device_list().filter(|d| is_chessnut_usb(d) && d.product_id() == pid) {
            match d.open_device(&api) {
                Ok(dev) => {
                    opened = Some(dev);
                    break;
                }
                Err(e) if cfg!(target_os = "linux") => {
                    last_err = format!(
                        "Could not open the board over USB: {e}. Linux needs a permission rule for the board; see \"Linux\" in the Boardlink README"
                    )
                }
                Err(e) => last_err = format!("Could not open the board over USB: {e}"),
            }
        }
        let Some(dev) = opened else {
            let mut g = self.lock();
            g.snap = Snapshot { status: "none".into(), info: Some(format!("Could not connect: {last_err}")), ..Default::default() };
            drop(g);
            self.publish();
            return Err(last_err);
        };
        let mut driver = drivers::make("chessnut").ok_or("unknown board type")?;
        let init = driver.init();
        let dev = Arc::new(Mutex::new(dev));
        let generation = {
            let mut g = self.lock();
            g.generation += 1;
            g.snap = Snapshot {
                status: "connected".into(),
                kind: "usb".into(),
                driver: Some("chessnut".into()),
                name: Some(name.clone()),
                caps: Some(driver.caps()),
                ..Default::default()
            };
            g.driver = Some(driver);
            g.hid = Some(dev.clone());
            g.address = Some(address);
            g.generation
        };
        self.note(format!("connect {name} over USB"));
        let me = self.clone();
        std::thread::spawn(move || {
            let mut buf = [0u8; 64];
            let mut failures = 0;
            loop {
                if me.lock().generation != generation {
                    return;
                }
                let read = dev.lock().unwrap_or_else(|e| e.into_inner()).read_timeout(&mut buf, 100);
                match read {
                    Ok(0) => {}
                    Ok(n) => {
                        failures = 0;
                        let data = &buf[..n];
                        // Over USB everything arrives on one pipe; the first byte tells what it is.
                        let ch = if data[0] == 0x01 { drivers::chessnut::BOARD_NOTIFY } else { drivers::chessnut::RESPONSE };
                        let events = {
                            let mut g = me.lock();
                            if g.generation != generation {
                                return;
                            }
                            let key = data[..n.min(34)].to_vec();
                            if g.last_rx.as_ref() != Some(&key) {
                                g.last_rx = Some(key);
                                if g.log.len() >= 80 {
                                    g.log.pop_front();
                                }
                                let t = g.started.elapsed().as_millis();
                                g.log.push_back(format!("{:>7}.{:03} rx {}", t / 1000, t % 1000, hex(data)));
                            }
                            g.driver.as_mut().map(|d| d.on_data(Some(ch), data)).unwrap_or_default()
                        };
                        me.apply(events);
                    }
                    Err(e) => {
                        failures += 1;
                        if failures < 5 {
                            std::thread::sleep(std::time::Duration::from_millis(100));
                            continue;
                        }
                        let mut g = me.lock();
                        if g.generation == generation {
                            g.generation += 1;
                            g.hid = None;
                            g.driver = None;
                            g.address = None;
                            g.position = None;
                            g.snap = Snapshot { status: "none".into(), info: Some(format!("Board disconnected: {e}")), ..Default::default() };
                            drop(g);
                            me.publish();
                        }
                        return;
                    }
                }
                // Let a waiting write take the device.
                std::thread::sleep(std::time::Duration::from_millis(5));
            }
        });
        self.send(init).await;
        self.publish();
        self.watch_first_position();
        Ok(())
    }

    async fn scan_ble(&self, millis: u64) -> Result<Vec<FoundBoard>, String> {
        if !tauri_plugin_blec::check_permissions(true).await.map_err(|e| e.to_string())? {
            return Err("Bluetooth permission was not granted".into());
        }
        let h = tauri_plugin_blec::get_handler().map_err(|e| e.to_string())?;
        let (tx, mut rx) = tokio::sync::mpsc::channel(16);
        h.discover(Some(tx), millis, ScanFilter::None, false).await.map_err(|e| e.to_string())?;
        let mut latest = vec![];
        let deadline = tokio::time::Instant::now() + std::time::Duration::from_millis(millis + 500);
        while let Ok(Some(devs)) = tokio::time::timeout_at(deadline, rx.recv()).await {
            latest = devs;
        }
        let mut found: Vec<FoundBoard> = latest
            .into_iter()
            .filter(|d| !d.name.is_empty())
            .map(|d| FoundBoard {
                driver: drivers::ble_driver_for_name(&d.name).map(String::from),
                address: d.address,
                name: d.name,
                rssi: d.rssi,
            })
            .collect();
        found.sort_by_key(|f| (f.driver.is_none(), -(f.rssi.unwrap_or(-200) as i32)));
        Ok(found)
    }

    pub async fn connect_ble(&self, address: String, name: String, driver_id: String) -> Result<(), String> {
        self.disconnect().await;
        let mut driver = drivers::make(&driver_id).ok_or("unknown board type")?;
        let generation = {
            let mut g = self.lock();
            g.generation += 1;
            g.generation
        };
        self.note(format!("connect {name} as {driver_id}"));
        {
            let mut g = self.lock();
            g.snap = Snapshot {
                status: "connecting".into(),
                kind: "ble".into(),
                driver: Some(driver_id.clone()),
                name: Some(name.clone()),
                caps: Some(driver.caps()),
                ..Default::default()
            };
        }
        self.publish();
        let h = tauri_plugin_blec::get_handler().map_err(|e| e.to_string())?;
        let me = self.clone();
        let on_dc = OnDisconnectHandler::from_sync(move || {
            {
                let mut g = me.lock();
                // A late report about an older connection must not clear the current one.
                if g.generation != generation {
                    return;
                }
                g.generation += 1;
                g.address = None;
                g.driver = None;
                g.position = None;
                g.snap = Snapshot { status: "none".into(), info: Some("Board disconnected".into()), ..Default::default() };
            }
            me.note("disconnected by the board or the system".into());
            me.publish();
        });
        let res: Result<(), String> = async {
            h.connect(&address, on_dc, false).await.map_err(|e| e.to_string())?;
            // The first characteristic carries the position and must work; the others
            // (battery, replies) are optional so a firmware without them still connects.
            for (n, ch) in driver.notify_chars().into_iter().enumerate() {
                let me = self.clone();
                let sub = h.subscribe_to(&address, ch, None, move |data: Vec<u8>| {
                    let events = {
                        let mut g = me.lock();
                        if g.generation != generation {
                            return;
                        }
                        // Boards repeat their position several times a second; log changes only.
                        // The last four bytes of a long packet are usually a running timestamp.
                        let key = if data.len() > 8 { data[..data.len() - 4].to_vec() } else { data.clone() };
                        if g.last_rx.as_ref() != Some(&key) {
                            g.last_rx = Some(key);
                            if g.log.len() >= 80 {
                                g.log.pop_front();
                            }
                            let t = g.started.elapsed().as_millis();
                            g.log.push_back(format!("{:>7}.{:03} rx {}", t / 1000, t % 1000, hex(&data)));
                        }
                        match g.driver.as_mut() {
                            Some(d) => d.on_data(Some(ch), &data),
                            None => vec![],
                        }
                    };
                    me.apply(events);
                })
                .await;
                match sub {
                    Err(e) if n == 0 => return Err(e.to_string()),
                    Err(e) => log::warn!("optional notification {ch} unavailable: {e}"),
                    Ok(()) => {}
                }
            }
            Ok(())
        }
        .await;
        if let Err(e) = res {
            self.note(format!("connect failed: {e}"));
            // Bump first so the disconnect report for this attempt is ignored.
            let stale = {
                let mut g = self.lock();
                let stale = g.generation != generation;
                if !stale {
                    g.generation += 1;
                }
                stale
            };
            let _ = h.disconnect_device(&address).await;
            if stale {
                return Err(e);
            }
            {
                let mut g = self.lock();
                g.snap = Snapshot { status: "none".into(), info: Some(format!("Could not connect: {e}")), ..Default::default() };
            }
            self.publish();
            return Err(e);
        }
        let init = driver.init();
        let replaced = {
            let mut g = self.lock();
            if g.generation != generation {
                true
            } else {
                g.driver = Some(driver);
                g.address = Some(address.clone());
                g.snap.status = "connected".into();
                g.snap.info = None;
                false
            }
        };
        if replaced {
            // Disconnected (or replaced) while the connection was being set up.
            let _ = h.disconnect_device(&address).await;
            return Err("The board disconnected while connecting".into());
        }
        self.send(init).await;
        self.publish();
        self.watch_first_position();
        Ok(())
    }

    /// Some boards miss the first commands right after connecting. If no position has
    /// arrived after a few seconds, start the board again, then tell the user.
    fn watch_first_position(&self) {
        let me = self.clone();
        let address = self.lock().address.clone();
        tauri::async_runtime::spawn(async move {
            for attempt in 0..3 {
                tokio::time::sleep(std::time::Duration::from_secs(3)).await;
                let init = {
                    let mut g = me.lock();
                    if g.address != address || g.snap.status != "connected" || g.snap.placement.is_some() {
                        return;
                    }
                    if attempt == 2 {
                        g.snap.info = Some(
                            "Connected, but the board has not reported its pieces. Move a piece, or turn the board off and on and connect again.".into(),
                        );
                        vec![]
                    } else {
                        g.driver.as_mut().map(|d| d.init()).unwrap_or_default()
                    }
                };
                if init.is_empty() {
                    me.publish();
                    return;
                }
                me.send(init).await;
            }
        });
    }

    #[cfg(desktop)]
    pub fn serial_ports(&self) -> Vec<String> {
        serialport::available_ports().map(|v| v.into_iter().map(|p| p.port_name).collect()).unwrap_or_default()
    }

    #[cfg(desktop)]
    pub async fn connect_serial(&self, port: String, driver_id: String) -> Result<(), String> {
        use std::io::Read;
        self.disconnect().await;
        let mut driver = drivers::make(&driver_id).ok_or("unknown board type")?;
        let opened = serialport::new(&port, driver.baud())
            .timeout(std::time::Duration::from_millis(200))
            .open()
            .map_err(|e| {
                if cfg!(target_os = "linux") && e.to_string().to_lowercase().contains("permission") {
                    format!("Could not open {port}: {e}. Add yourself to the dialout group (sudo usermod -aG dialout $USER), then log out and back in")
                } else {
                    format!("Could not open {port}: {e}")
                }
            })?;
        let mut reader = opened.try_clone().map_err(|e| e.to_string())?;
        let init = driver.init();
        let generation = {
            let mut g = self.lock();
            g.generation += 1;
            g.snap = Snapshot {
                status: "connected".into(),
                kind: "serial".into(),
                driver: Some(driver_id.clone()),
                name: Some(format!("{} ({port})", drivers::DRIVERS.iter().find(|d| d.id == driver_id).map(|d| d.name).unwrap_or("Board"))),
                caps: Some(driver.caps()),
                ..Default::default()
            };
            g.driver = Some(driver);
            g.serial = Some(Arc::new(Mutex::new(opened)));
            g.generation
        };
        let me = self.clone();
        std::thread::spawn(move || {
            let mut buf = [0u8; 1024];
            loop {
                if me.lock().generation != generation {
                    return;
                }
                match reader.read(&mut buf) {
                    Ok(0) => {}
                    Ok(n) => {
                        let events = {
                            let mut g = me.lock();
                            g.driver.as_mut().map(|d| d.on_data(None, &buf[..n])).unwrap_or_default()
                        };
                        me.apply(events);
                    }
                    Err(e) if e.kind() == std::io::ErrorKind::TimedOut => {}
                    Err(e) => {
                        let mut g = me.lock();
                        if g.generation == generation {
                            g.serial = None;
                            g.driver = None;
                            g.snap = Snapshot { status: "none".into(), info: Some(format!("Board disconnected: {e}")), ..Default::default() };
                            drop(g);
                            me.publish();
                        }
                        return;
                    }
                }
            }
        });
        self.send(init).await;
        self.publish();
        Ok(())
    }

    pub fn connect_virtual(&self) {
        {
            let mut g = self.lock();
            g.generation += 1;
            #[cfg(desktop)]
            {
                g.serial = None;
            }
            #[cfg(desktop)]
            {
                g.hid = None;
            }
            g.driver = None;
            g.address = None;
            g.position = Some(Position::start());
            g.snap = Snapshot {
                status: "connected".into(),
                kind: "virtual".into(),
                driver: Some("virtual".into()),
                name: Some("Virtual board".into()),
                caps: Some(Caps {
                    piece_recognition: true,
                    leds: LedKind::PerSquare,
                    moves_pieces: false,
                    battery: false,
                    experimental: false,
                }),
                placement: Some(Position::start().placement()),
                ..Default::default()
            };
        }
        self.publish();
    }

    pub fn virtual_set(&self, placement: &str) -> Result<(), String> {
        let p = Position::from_placement(placement).ok_or("bad placement")?;
        if self.lock().snap.kind != "virtual" {
            return Err("not a virtual board".into());
        }
        self.apply(vec![Event::Position(p)]);
        Ok(())
    }

    pub async fn disconnect(&self) {
        let addr = {
            let mut g = self.lock();
            let a = g.address.take();
            g.generation += 1;
            #[cfg(desktop)]
            {
                g.serial = None;
            }
            #[cfg(desktop)]
            {
                g.hid = None;
            }
            g.driver = None;
            g.position = None;
            g.snap = Snapshot { status: "none".into(), ..Default::default() };
            a
        };
        if let Some(a) = addr.filter(|a| !a.starts_with(USB_PREFIX)) {
            if let Ok(h) = tauri_plugin_blec::get_handler() {
                let _ = h.disconnect_device(&a).await;
            }
        }
        self.publish();
    }

    pub async fn set_leds(&self, squares: Vec<String>) -> Result<(), String> {
        let mut idx: Vec<usize> = squares.iter().filter_map(|s| square_index(s)).collect();
        idx.sort_unstable();
        idx.dedup();
        let out = {
            let mut g = self.lock();
            let names: Vec<String> = idx.iter().map(|i| sq_name(*i)).collect();
            if g.snap.leds == names {
                return Ok(());
            }
            g.snap.leds = names;
            g.driver.as_mut().map(|d| d.leds(&idx)).unwrap_or_default()
        };
        self.send(out).await;
        self.publish();
        Ok(())
    }
}
