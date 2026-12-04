#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod database;
mod emulator_tracker;

use database::{SqlitePoiRecord, TotkDatabase};
use emulator_tracker::{detect_emulator_window, EmulatorWindowInfo};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};
use std::time::Duration;
use tauri::{Emitter, Manager, PhysicalPosition, PhysicalSize, State, WebviewWindow};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

struct OverlayState {
    click_through: Arc<AtomicBool>,
    click_through_recoverable: Arc<AtomicBool>,
    auto_dock: Arc<AtomicBool>,
    preferred_emulator: Arc<Mutex<String>>,
    db: Mutex<TotkDatabase>,
}

/// Applies true click-through (mouse events pass straight to Yuzu/Ryujinx) via Tauri + Win32.
fn apply_click_through(window: &WebviewWindow, enabled: bool) -> Result<(), String> {
    window
        .set_ignore_cursor_events(enabled)
        .map_err(|e| format!("Falha ao alternar click-through: {e}"))?;

    // Also emit event so React HUD updates visual border/badge immediately
    let _ = window.emit("overlay://click-through-changed", enabled);
    Ok(())
}

/// Positions and resizes the borderless transparent overlay to match the detected emulator bounds.
fn dock_overlay_to_emulator(window: &WebviewWindow, info: &EmulatorWindowInfo) {
    if !info.found || info.width < 320 || info.height < 240 {
        return;
    }
    let _ = window.set_position(PhysicalPosition::new(info.x, info.y));
    let _ = window.set_size(PhysicalSize::new(info.width as u32, info.height as u32));
}

#[tauri::command]
fn set_click_through(
    window: WebviewWindow,
    state: State<'_, OverlayState>,
    enabled: bool,
) -> Result<(), String> {
    if enabled && !state.click_through_recoverable.load(Ordering::SeqCst) {
        return Err("O atalho Alt+T está ocupado. Libere-o antes de ativar a passagem de cliques.".into());
    }
    apply_click_through(&window, enabled)?;
    state.click_through.store(enabled, Ordering::SeqCst);
    Ok(())
}

#[tauri::command]
fn set_auto_dock(
    window: WebviewWindow,
    state: State<'_, OverlayState>,
    enabled: bool,
    preferred_emulator: String,
) -> Result<EmulatorWindowInfo, String> {
    state.auto_dock.store(enabled, Ordering::SeqCst);
    if let Ok(mut pref) = state.preferred_emulator.lock() {
        *pref = preferred_emulator.clone();
    }
    let info = detect_emulator_window(&preferred_emulator);
    if enabled && info.found {
        dock_overlay_to_emulator(&window, &info);
    }
    Ok(info)
}

#[tauri::command]
fn get_detected_emulator(state: State<'_, OverlayState>) -> EmulatorWindowInfo {
    let pref = state
        .preferred_emulator
        .lock()
        .map(|s| s.clone())
        .unwrap_or_else(|_| "auto".to_string());
    detect_emulator_window(&pref)
}

#[tauri::command]
fn query_pois_bbox(
    state: State<'_, OverlayState>,
    profile_id: String,
    layer: String,
    min_x: i32,
    max_x: i32,
    min_y: i32,
    max_y: i32,
) -> Result<Vec<SqlitePoiRecord>, String> {
    let db = state.db.lock().map_err(|_| "Lock SQLite indisponível")?;
    db.query_pois_in_bbox(&profile_id, &layer, min_x, max_x, min_y, max_y)
        .map_err(|e| format!("Erro SQLite: {e}"))
}

#[tauri::command]
fn set_poi_completion(
    state: State<'_, OverlayState>,
    profile_id: String,
    poi_id: String,
    status: String,
    chest_looted: bool,
) -> Result<(), String> {
    let db = state.db.lock().map_err(|_| "Lock SQLite indisponível")?;
    db.set_poi_status(&profile_id, &poi_id, &status, chest_looted)
        .map_err(|e| format!("Erro SQLite ao atualizar POI: {e}"))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            // Initialize local SQLite database inside app data directory
            let app_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&app_dir)?;
            let db_path = app_dir.join("purah_pad_totk.sqlite");
            let db = TotkDatabase::open(&db_path)?;

            let click_through = Arc::new(AtomicBool::new(false));
            let click_through_recoverable = Arc::new(AtomicBool::new(false));
            let auto_dock = Arc::new(AtomicBool::new(true));
            let preferred_emulator = Arc::new(Mutex::new("auto".to_string()));

            app.manage(OverlayState {
                click_through: Arc::clone(&click_through),
                click_through_recoverable: Arc::clone(&click_through_recoverable),
                auto_dock: Arc::clone(&auto_dock),
                preferred_emulator: Arc::clone(&preferred_emulator),
                db: Mutex::new(db),
            });

            let overlay_win = app
                .get_webview_window("overlay")
                .expect("Janela 'overlay' definida em tauri.conf.json");

            // Ensure always-on-top & no OS decorations
            let _ = overlay_win.set_always_on_top(true);

            // Global Hotkey 1: F9 — Show/Hide overlay immediately without Alt+Tab
            let win_toggle = overlay_win.clone();
            let f9 = Shortcut::new(None, Code::F9);
            let _ = app.global_shortcut().on_shortcut(f9, move |_app, _sc, ev| {
                if ev.state() == ShortcutState::Pressed {
                    if let Ok(visible) = win_toggle.is_visible() {
                        if visible {
                            let _ = win_toggle.hide();
                        } else {
                            let _ = win_toggle.show();
                            let _ = win_toggle.set_focus();
                        }
                    }
                }
            });

            // Global Hotkey 2: Alt+T — Toggle click-through (gameplay <-> overlay interaction)
            let win_ct = overlay_win.clone();
            let ct_flag = Arc::clone(&click_through);
            let alt_t = Shortcut::new(Some(Modifiers::ALT), Code::KeyT);
            let click_hotkey = app.global_shortcut().on_shortcut(alt_t, move |_app, _sc, ev| {
                if ev.state() == ShortcutState::Pressed {
                    let next = !ct_flag.load(Ordering::SeqCst);
                    if apply_click_through(&win_ct, next).is_err() { return; }
                    ct_flag.store(next, Ordering::SeqCst);
                    if !next {
                        let _ = win_ct.set_focus();
                    }
                }
            });

            click_through_recoverable.store(click_hotkey.is_ok(), Ordering::SeqCst);

            // Global Hotkey 3: Ctrl+Shift+K — Instant Quick Search & focus
            let win_search = overlay_win.clone();
            let ct_search = Arc::clone(&click_through);
            let ctrl_shift_k = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyK);
            let _ = app.global_shortcut().on_shortcut(ctrl_shift_k, move |_app, _sc, ev| {
                if ev.state() == ShortcutState::Pressed {
                    if apply_click_through(&win_search, false).is_ok() {
                        ct_search.store(false, Ordering::SeqCst);
                    }
                    let _ = win_search.show();
                    let _ = win_search.set_focus();
                    let _ = win_search.emit("overlay://open-quick-search", ());
                }
            });

            // Global Hotkey 4: Alt+M — Toggle Dedicated Map / Minimap mode
            let win_map = overlay_win.clone();
            let alt_m = Shortcut::new(Some(Modifiers::ALT), Code::KeyM);
            let _ = app.global_shortcut().on_shortcut(alt_m, move |_app, _sc, ev| {
                if ev.state() == ShortcutState::Pressed {
                    let _ = win_map.show();
                    let _ = win_map.emit("overlay://toggle-map-mode", ());
                }
            });

            // Background emulator window auto-docking loop (4 Hz, ultra-low CPU)
            let win_dock = overlay_win.clone();
            let dock_enabled = Arc::clone(&auto_dock);
            let pref_emu = Arc::clone(&preferred_emulator);
            std::thread::spawn(move || {
                let mut last_rect: Option<(i32, i32, i32, i32)> = None;
                loop {
                    std::thread::sleep(Duration::from_millis(250));
                    if !dock_enabled.load(Ordering::SeqCst) {
                        last_rect = None;
                        continue;
                    }
                    let pref = pref_emu
                        .lock()
                        .map(|s| s.clone())
                        .unwrap_or_else(|_| "auto".to_string());
                    let info = detect_emulator_window(&pref);
                    if info.found {
                        let cur = (info.x, info.y, info.width, info.height);
                        if last_rect != Some(cur) {
                            dock_overlay_to_emulator(&win_dock, &info);
                            last_rect = Some(cur);
                            let _ = win_dock.emit("overlay://emulator-docked", &info);
                        }
                    } else {
                        last_rect = None;
                    }
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            set_click_through,
            set_auto_dock,
            get_detected_emulator,
            query_pois_bbox,
            set_poi_completion
        ])
        .run(tauri::generate_context!())
        .expect("Erro ao iniciar o Purah Pad TotK Overlay");
}
