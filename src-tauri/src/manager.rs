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

#[derive(Default)]
struct Inner {
    snap: Snapshot,
    driver: Option<Box<dyn Driver>>,
    address: Option<String>,
    position: Option<Position>,
    move_delay_ms: u32,
    /// Bumped on every connect/disconnect so old reader threads stop.
    generation: u64,
    #[cfg(desktop)]
    serial: Option<Arc<Mutex<Box<dyn serialport::SerialPort>>>>,
}

#[derive(Clone)]
pub struct Manager {
    app: AppHandle,
    inner: Arc<Mutex<Inner>>,
}

fn sq_name(i: usize) -> String {
    format!("{}{}", (b'a' + (i % 8) as u8) as char, i / 8 + 1)
}

impl Manager {
    pub fn new(app: AppHandle) -> Self {
        let m = Manager { app, inner: Arc::new(Mutex::new(Inner::default())) };
        m.inner.lock().unwrap().snap.status = "none".into();
        let poll = m.clone();
        tauri::async_runtime::spawn(async move {
            loop {
                tokio::time::sleep(std::time::Duration::from_secs(20)).await;
                let out = {
                    let mut g = poll.inner.lock().unwrap();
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
        let g = self.inner.lock().unwrap();
        let mut s = g.snap.clone();
        s.move_delay_ms = if g.move_delay_ms == 0 { 500 } else { g.move_delay_ms };
        s
    }

    pub fn set_move_delay(&self, millis: u32) {
        self.inner.lock().unwrap().move_delay_ms = millis.clamp(150, 3000);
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
        {
            let mut g = self.inner.lock().unwrap();
            for e in events {
                match e {
                    Event::Position(p) => {
                        g.position = Some(p);
                        g.snap.placement = Some(p.placement());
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
            let port = self.inner.lock().unwrap().serial.clone();
            if let Some(port) = port {
                use std::io::Write;
                let mut p = port.lock().unwrap();
                for o in outs.iter().filter(|o| o.ch.is_none()) {
                    if let Err(e) = p.write_all(&o.data).and_then(|_| p.flush()) {
                        log::warn!("serial write failed: {e}");
                    }
                }
                return;
            }
        }
        let Ok(h) = tauri_plugin_blec::get_handler() else { return };
        let addr = self.inner.lock().unwrap().address.clone();
        let Some(addr) = addr else { return };
        for o in outs {
            if let Some(ch) = o.ch {
                // Boards differ in which kind of write their command characteristic accepts.
                if let Err(e) = h.send_data_to(&addr, ch, None, &o.data, WriteType::WithResponse).await {
                    if let Err(e2) = h.send_data_to(&addr, ch, None, &o.data, WriteType::WithoutResponse).await {
                        log::warn!("write failed: {e}; without response: {e2}");
                    }
                }
            }
        }
    }

    pub async fn scan(&self, millis: u64) -> Result<Vec<FoundBoard>, String> {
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
        {
            let mut g = self.inner.lock().unwrap();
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
                let mut g = me.inner.lock().unwrap();
                g.address = None;
                g.driver = None;
                g.snap.status = "none".into();
                g.snap.info = Some("Board disconnected".into());
            }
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
                        let mut g = me.inner.lock().unwrap();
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
            let _ = h.disconnect_device(&address).await;
            {
                let mut g = self.inner.lock().unwrap();
                g.snap.status = "none".into();
                g.snap.info = Some(format!("Could not connect: {e}"));
            }
            self.publish();
            return Err(e);
        }
        let init = driver.init();
        {
            let mut g = self.inner.lock().unwrap();
            g.driver = Some(driver);
            g.address = Some(address);
            g.snap.status = "connected".into();
            g.snap.info = None;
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
        let address = self.inner.lock().unwrap().address.clone();
        tauri::async_runtime::spawn(async move {
            for attempt in 0..3 {
                tokio::time::sleep(std::time::Duration::from_secs(3)).await;
                let init = {
                    let mut g = me.inner.lock().unwrap();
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
            .map_err(|e| format!("Could not open {port}: {e}"))?;
        let mut reader = opened.try_clone().map_err(|e| e.to_string())?;
        let init = driver.init();
        let generation = {
            let mut g = self.inner.lock().unwrap();
            g.generation += 1;
            g.snap = Snapshot {
                status: "connected".into(),
                kind: "serial".into(),
                driver: Some(driver_id),
                name: Some(format!("{} ({port})", drivers::DRIVERS.iter().find(|d| Some(d.id) == g.snap.driver.as_deref()).map(|d| d.name).unwrap_or("Board"))),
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
                if me.inner.lock().unwrap().generation != generation {
                    return;
                }
                match reader.read(&mut buf) {
                    Ok(0) => {}
                    Ok(n) => {
                        let events = {
                            let mut g = me.inner.lock().unwrap();
                            g.driver.as_mut().map(|d| d.on_data(None, &buf[..n])).unwrap_or_default()
                        };
                        me.apply(events);
                    }
                    Err(e) if e.kind() == std::io::ErrorKind::TimedOut => {}
                    Err(e) => {
                        let mut g = me.inner.lock().unwrap();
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
            let mut g = self.inner.lock().unwrap();
            g.generation += 1;
            #[cfg(desktop)]
            {
                g.serial = None;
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
        if self.inner.lock().unwrap().snap.kind != "virtual" {
            return Err("not a virtual board".into());
        }
        self.apply(vec![Event::Position(p)]);
        Ok(())
    }

    pub async fn disconnect(&self) {
        let addr = {
            let mut g = self.inner.lock().unwrap();
            let a = g.address.take();
            g.generation += 1;
            #[cfg(desktop)]
            {
                g.serial = None;
            }
            g.driver = None;
            g.position = None;
            g.snap = Snapshot { status: "none".into(), ..Default::default() };
            a
        };
        if let Some(a) = addr {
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
            let mut g = self.inner.lock().unwrap();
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
