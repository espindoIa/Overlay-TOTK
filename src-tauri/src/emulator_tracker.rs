use serde::Serialize;

/// Bounding box and metadata for a detected Nintendo Switch emulator window on Windows 11.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EmulatorWindowInfo {
    pub found: bool,
    pub emulator_name: Option<String>,
    pub window_title: Option<String>,
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
    pub is_borderless_fullscreen: bool,
}

impl Default for EmulatorWindowInfo {
    fn default() -> Self {
        Self {
            found: false,
            emulator_name: None,
            window_title: None,
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            is_borderless_fullscreen: false,
        }
    }
}

/// Known Nintendo Switch emulator window title signatures (case-insensitive).
const EMULATOR_SIGNATURES: &[(&str, &str)] = &[
    ("ryujinx", "Ryujinx"),
    ("yuzu", "Yuzu"),
    ("sudachi", "Sudachi"),
    ("suyu", "Suyu"),
    ("torzu", "Torzu"),
    ("citron", "Citron"),
    ("eden", "Eden"),
];

/// Matches window title against known emulator signatures and optional user preference.
pub fn match_emulator_title(title: &str, preferred: &str) -> Option<&'static str> {
    let lower = title.to_lowercase();
    // Ignore our own overlay window
    if lower.contains("purah pad") || preferred.eq_ignore_ascii_case("manual") {
        return None;
    }

    let pref = preferred.to_lowercase();
    for (needle, display) in EMULATOR_SIGNATURES {
        if lower.contains(needle) {
            if pref == "auto" || pref.is_empty() || pref == *needle {
                return Some(display);
            }
            if pref == "ryujinx" && *needle == "ryujinx" {
                return Some(display);
            }
            if pref == "yuzu" && (*needle == "yuzu" || *needle == "suyu" || *needle == "torzu" || *needle == "sudachi") {
                return Some(display);
            }
        }
    }

    // Fallback: match Tears of the Kingdom title directly when running under custom forks
    if (pref == "auto" || pref.is_empty()) && (lower.contains("tears of the kingdom") || lower.contains("0100f2c0115b6000")) {
        return Some("Switch Emulator (TotK)");
    }

    None
}

#[cfg(target_os = "windows")]
pub fn detect_emulator_window(preferred: &str) -> EmulatorWindowInfo {
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;
    use windows::Win32::Foundation::{BOOL, HWND, LPARAM, RECT};
    use windows::Win32::Graphics::Dwm::{DwmGetWindowAttribute, DWMWA_EXTENDED_FRAME_BOUNDS};
    use windows::Win32::UI::WindowsAndMessaging::{
        EnumWindows, GetSystemMetrics, GetWindowRect, GetWindowTextLengthW, GetWindowTextW,
        IsIconic, IsWindowVisible, SM_CXSCREEN, SM_CYSCREEN,
    };

    struct SearchCtx<'a> {
        preferred: &'a str,
        result: Option<EmulatorWindowInfo>,
    }

    unsafe extern "system" fn enum_proc(hwnd: HWND, lparam: LPARAM) -> BOOL {
        let ctx = &mut *(lparam.0 as *mut SearchCtx);
        if !IsWindowVisible(hwnd).as_bool() || IsIconic(hwnd).as_bool() {
            return BOOL(1);
        }

        let len = GetWindowTextLengthW(hwnd);
        if len <= 0 {
            return BOOL(1);
        }

        let mut buf = vec![0u16; (len + 1) as usize];
        let copied = GetWindowTextW(hwnd, &mut buf);
        if copied <= 0 {
            return BOOL(1);
        }

        let title = OsString::from_wide(&buf[..copied as usize])
            .to_string_lossy()
            .to_string();

        if let Some(emu_name) = match_emulator_title(&title, ctx.preferred) {
            let mut rect = RECT::default();
            // Prefer DWM extended frame bounds on Windows 11 to avoid invisible drop-shadow margins
            let dwm_res = DwmGetWindowAttribute(
                hwnd,
                DWMWA_EXTENDED_FRAME_BOUNDS,
                &mut rect as *mut RECT as *mut _,
                std::mem::size_of::<RECT>() as u32,
            );
            if dwm_res.is_err() && GetWindowRect(hwnd, &mut rect).is_err() {
                return BOOL(1);
            }

            let width = rect.right - rect.left;
            let height = rect.bottom - rect.top;
            if width < 320 || height < 240 {
                return BOOL(1);
            }

            let screen_w = GetSystemMetrics(SM_CXSCREEN);
            let screen_h = GetSystemMetrics(SM_CYSCREEN);
            let is_borderless = width >= screen_w - 4 && height >= screen_h - 4;

            ctx.result = Some(EmulatorWindowInfo {
                found: true,
                emulator_name: Some(emu_name.to_string()),
                window_title: Some(title),
                x: rect.left,
                y: rect.top,
                width,
                height,
                is_borderless_fullscreen: is_borderless,
            });
            return BOOL(0); // Stop enumeration once target emulator is found
        }

        BOOL(1)
    }

    let mut ctx = SearchCtx {
        preferred,
        result: None,
    };

    unsafe {
        let _ = EnumWindows(Some(enum_proc), LPARAM(&mut ctx as *mut SearchCtx as isize));
    }

    ctx.result.unwrap_or_default()
}

#[cfg(not(target_os = "windows"))]
pub fn detect_emulator_window(_preferred: &str) -> EmulatorWindowInfo {
    EmulatorWindowInfo::default()
}
