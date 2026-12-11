use crate::config::AppConfig;
use crate::error::{AppError, AppResult};
use crate::paths::AppPaths;
use serde::Serialize;
use std::io::Write;
use std::path::PathBuf;
use sysinfo::{Disks, System};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiskSpaceInfo {
    pub drive: String,
    pub total_bytes: u64,
    pub free_bytes: u64,
    pub used_pct: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemDiagnostics {
    pub os_name: String,
    pub os_version: String,
    pub cpu_brand: String,
    pub cpu_cores: usize,
    pub total_memory_mb: u64,
    pub used_memory_mb: u64,
    pub app_data_dir: String,
}

pub fn get_disk_space(cfg: &AppConfig, paths: &AppPaths) -> DiskSpaceInfo {
    let target = if !cfg.download_dir.trim().is_empty() {
        PathBuf::from(&cfg.download_dir)
    } else {
        paths.app_data_dir.clone()
    };
    let target_str = target.to_string_lossy().to_lowercase();
    let disks = Disks::new_with_refreshed_list();
    let mut best: Option<&sysinfo::Disk> = None;
    for d in disks.list() {
        let mp = d.mount_point().to_string_lossy().to_lowercase();
        if target_str.starts_with(&mp) {
            if best.map(|b| mp.len() > b.mount_point().to_string_lossy().len()).unwrap_or(true) {
                best = Some(d);
            }
        }
    }
    let disk = best.or_else(|| disks.list().first());
    if let Some(d) = disk {
        let total = d.total_space();
        let avail = d.available_space();
        let used_pct = if total > 0 {
            ((total.saturating_sub(avail)) as f64 / total as f64) * 100.0
        } else {
            0.0
        };
        let mount = d.mount_point().to_string_lossy().trim_end_matches('\\').to_string();
        return DiskSpaceInfo {
            drive: format!("NVMe {}", mount),
            total_bytes: total,
            free_bytes: avail,
            used_pct,
        };
    }
    DiskSpaceInfo {
        drive: "Disk C:".into(),
        total_bytes: 0,
        free_bytes: 0,
        used_pct: 0.0,
    }
}

pub fn get_system_diagnostics(paths: &AppPaths) -> SystemDiagnostics {
    let mut sys = System::new_all();
    sys.refresh_memory();
    sys.refresh_cpu_all();
    let cpu_brand = sys
        .cpus()
        .first()
        .map(|c| c.brand().trim().to_string())
        .unwrap_or_else(|| "CPU".into());
    SystemDiagnostics {
        os_name: System::name().unwrap_or_else(|| "Windows".into()),
        os_version: System::os_version().unwrap_or_default(),
        cpu_brand,
        cpu_cores: sys.cpus().len(),
        total_memory_mb: sys.total_memory() / (1024 * 1024),
        used_memory_mb: sys.used_memory() / (1024 * 1024),
        app_data_dir: paths.app_data_dir.to_string_lossy().to_string(),
    }
}

pub fn pick_file_native(title: &str, filter: Option<&str>) -> Option<String> {
    let mut dlg = rfd::FileDialog::new().set_title(title);
    if let Some(f) = filter.filter(|s| !s.trim().is_empty()) {
        let exts: Vec<&str> = f
            .split([',', ';', ' '])
            .map(|s| s.trim().trim_start_matches("*."))
            .filter(|s| !s.is_empty() && *s != "*")
            .collect();
        if !exts.is_empty() {
            dlg = dlg.add_filter("Files", &exts);
        }
    }
    dlg.pick_file().map(|p| p.to_string_lossy().to_string())
}

pub fn pick_folder_native(title: &str) -> Option<String> {
    rfd::FileDialog::new()
        .set_title(title)
        .pick_folder()
        .map(|p| p.to_string_lossy().to_string())
}

pub fn save_file_native(title: &str, default_name: Option<&str>) -> Option<String> {
    let mut dlg = rfd::FileDialog::new().set_title(title);
    if let Some(name) = default_name.filter(|s| !s.trim().is_empty()) {
        dlg = dlg.set_file_name(name);
    }
    dlg.save_file().map(|p| p.to_string_lossy().to_string())
}

pub fn open_external_url(url: &str) -> AppResult<()> {
    let trimmed = url.trim();
    if !trimmed.starts_with("http://") && !trimmed.starts_with("https://") {
        return Err(AppError::Security("Only http:// and https:// URLs are allowed".into()));
    }
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        use std::process::Command;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        Command::new("rundll32")
            .args(["url.dll,FileProtocolHandler", trimmed])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()?;
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = std::process::Command::new("xdg-open").arg(trimmed).spawn();
    }
    Ok(())
}

pub fn open_folder(path: &str) -> AppResult<()> {
    let p = crate::paths::validate_safe_user_path(path)?;
    let target = if p.is_file() {
        p.parent().unwrap_or(&p)
    } else {
        &p
    };
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer").arg(target).spawn()?;
    }
    Ok(())
}

pub fn update_discord_presence(client_id: &str, active: bool, title: Option<&str>, platform: Option<&str>) {
    if client_id.trim().is_empty() {
        return;
    }
    #[cfg(target_os = "windows")]
    {
        for idx in 0..10 {
            let pipe_path = format!(r"\\?\pipe\discord-ipc-{}", idx);
            let Ok(mut pipe) = std::fs::OpenOptions::new().read(true).write(true).open(&pipe_path) else {
                continue;
            };
            let hs = serde_json::json!({ "v": 1, "client_id": client_id.trim() }).to_string();
            let _ = write_discord_frame(&mut pipe, 0, &hs);
            let payload = if active {
                serde_json::json!({
                    "cmd": "SET_ACTIVITY",
                    "args": {
                        "pid": std::process::id(),
                        "activity": {
                            "details": format!("Playing {}", title.unwrap_or("AZMEUS")),
                            "state": platform.unwrap_or("PC"),
                        }
                    },
                    "nonce": format!("{}", chrono::Utc::now().timestamp_millis())
                })
            } else {
                serde_json::json!({
                    "cmd": "SET_ACTIVITY",
                    "args": { "pid": std::process::id() },
                    "nonce": format!("{}", chrono::Utc::now().timestamp_millis())
                })
            };
            let _ = write_discord_frame(&mut pipe, 1, &payload.to_string());
            break;
        }
    }
}

fn write_discord_frame(w: &mut impl Write, opcode: u32, json: &str) -> std::io::Result<()> {
    let bytes = json.as_bytes();
    w.write_all(&opcode.to_le_bytes())?;
    w.write_all(&(bytes.len() as u32).to_le_bytes())?;
    w.write_all(bytes)?;
    w.flush()
}

pub fn get_windows_startup() -> bool {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        use std::process::Command;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let out = Command::new("reg")
            .args(["query", r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run", "/v", "AZMEUS"])
            .creation_flags(CREATE_NO_WINDOW)
            .output();
        return out.map(|o| o.status.success()).unwrap_or(false);
    }
    #[cfg(not(target_os = "windows"))]
    false
}

pub fn set_windows_startup(enabled: bool) -> AppResult<bool> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        use std::process::Command;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        if enabled {
            let exe = std::env::current_exe()?;
            let val = format!("\"{}\"", exe.to_string_lossy());
            Command::new("reg")
                .args([
                    "add",
                    r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                    "/v",
                    "AZMEUS",
                    "/t",
                    "REG_SZ",
                    "/d",
                    &val,
                    "/f",
                ])
                .creation_flags(CREATE_NO_WINDOW)
                .status()?;
        } else {
            let _ = Command::new("reg")
                .args([
                    "delete",
                    r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                    "/v",
                    "AZMEUS",
                    "/f",
                ])
                .creation_flags(CREATE_NO_WINDOW)
                .status();
        }
    }
    Ok(enabled)
}
