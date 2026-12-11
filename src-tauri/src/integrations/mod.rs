pub mod ea;
pub mod epic;
pub mod gog;
pub mod manual;
pub mod recomp;
pub mod steam;
pub mod ubisoft;
pub mod xbox;

use serde::{Deserialize, Serialize};
use std::collections::HashSet;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DetectedGame {
    pub title: String,
    pub platform: String,
    pub provider: String,
    pub executable_path: String,
    pub working_dir: String,
    pub steam_appid: Option<String>,
    pub cover_url: Option<String>,
}

pub trait PlatformProvider: Send + Sync {
    fn id(&self) -> &'static str;
    fn detect_installed(&self) -> Vec<DetectedGame>;
}

pub fn scan_all_platforms(custom_folder: Option<&str>) -> Vec<DetectedGame> {
    let mut results = Vec::new();
    let mut seen_exes = HashSet::new();

    if let Some(folder) = custom_folder.map(str::trim).filter(|s| !s.is_empty()) {
        for g in manual::scan_directory_shallow(std::path::Path::new(folder), "pc", "manual", 2) {
            let key = g.executable_path.to_lowercase();
            if seen_exes.insert(key) {
                results.push(g);
            }
        }
        return results;
    }

    let providers: Vec<Box<dyn PlatformProvider>> = vec![
        Box::new(recomp::RecompProvider),
        Box::new(steam::SteamProvider),
        Box::new(epic::EpicProvider),
        Box::new(gog::GogProvider),
        Box::new(ubisoft::UbisoftProvider),
        Box::new(ea::EaProvider),
        Box::new(xbox::XboxProvider),
        Box::new(manual::ManualProvider),
    ];

    for provider in providers {
        for g in provider.detect_installed() {
            let key = g.executable_path.to_lowercase();
            if !key.is_empty() && seen_exes.insert(key) {
                results.push(g);
            }
        }
    }

    results
}

#[cfg(target_os = "windows")]
pub(crate) fn reg_query_value(key: &str, value_name: &str) -> Option<String> {
    use std::os::windows::process::CommandExt;
    use std::process::Command;
    const CREATE_NO_WINDOW: u32 = 0x08000000;
    let out = Command::new("reg")
        .args(["query", key, "/v", value_name])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    let text = String::from_utf8_lossy(&out.stdout);
    for line in text.lines() {
        if line.contains(value_name) {
            if let Some(idx) = line.find("REG_SZ").or_else(|| line.find("REG_EXPAND_SZ")) {
                let rest = &line[idx..];
                let mut parts = rest.splitn(2, char::is_whitespace);
                let _ = parts.next();
                if let Some(val) = parts.next() {
                    let trimmed = val.trim();
                    if !trimmed.is_empty() {
                        return Some(trimmed.to_string());
                    }
                }
            }
        }
    }
    None
}

#[cfg(not(target_os = "windows"))]
pub(crate) fn reg_query_value(_key: &str, _value_name: &str) -> Option<String> {
    None
}

pub(crate) fn find_main_exe(dir: &std::path::Path) -> Option<std::path::PathBuf> {
    if !dir.exists() || !dir.is_dir() {
        return None;
    }
    let ignored = [
        "unins000.exe",
        "uninstall.exe",
        "crashhandler.exe",
        "crashpad_handler.exe",
        "unitycrashhandler64.exe",
        "unitycrashhandler32.exe",
        "dxsetup.exe",
        "vcredist_x64.exe",
        "vcredist_x86.exe",
        "ue4prereqsetup_x64.exe",
        "ueprereqsetup_x64.exe",
    ];
    let mut best: Option<(u64, std::path::PathBuf)> = None;
    if let Ok(entries) = std::fs::read_dir(dir) {
        for ent in entries.flatten() {
            let p = ent.path();
            if p.is_file() {
                let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
                if ext == "exe" {
                    let name = p.file_name().and_then(|n| n.to_str()).unwrap_or("").to_lowercase();
                    if ignored.iter().any(|ig| name == *ig) || name.contains("unins") || name.contains("setup") {
                        continue;
                    }
                    let size = std::fs::metadata(&p).map(|m| m.len()).unwrap_or(0);
                    if best.as_ref().map(|(s, _)| size > *s).unwrap_or(true) {
                        best = Some((size, p));
                    }
                }
            }
        }
    }
    best.map(|(_, p)| p)
}
