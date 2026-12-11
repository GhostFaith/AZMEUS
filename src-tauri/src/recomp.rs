use crate::error::AppResult;
use serde::Serialize;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RomDetectionResult {
    pub found: bool,
    pub path: Option<String>,
}

pub fn detect_local_rom(title: &str, recomp_rom_dir: Option<&str>) -> AppResult<RomDetectionResult> {
    let mut search_dirs = Vec::new();
    if let Some(d) = recomp_rom_dir.filter(|s| !s.trim().is_empty()) {
        search_dirs.push(PathBuf::from(d));
    }
    if let Some(dl) = dirs::download_dir() {
        search_dirs.push(dl);
    }

    let tokens: Vec<String> = title
        .to_lowercase()
        .split(|c: char| !c.is_alphanumeric())
        .filter(|w| w.len() >= 3)
        .map(String::from)
        .collect();

    let rom_exts = ["z64", "n64", "v64", "iso", "bin", "wad", "nsp", "xci", "chd"];

    for dir in search_dirs {
        if !dir.exists() {
            continue;
        }
        let Ok(entries) = std::fs::read_dir(&dir) else { continue; };
        for ent in entries.flatten() {
            let p = ent.path();
            if !p.is_file() {
                continue;
            }
            let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
            if !rom_exts.contains(&ext.as_str()) {
                continue;
            }
            let fname = p.file_name().and_then(|n| n.to_str()).unwrap_or("").to_lowercase();
            if tokens.is_empty() || tokens.iter().any(|t| fname.contains(t)) {
                return Ok(RomDetectionResult {
                    found: true,
                    path: Some(p.to_string_lossy().to_string()),
                });
            }
        }
    }

    Ok(RomDetectionResult {
        found: false,
        path: None,
    })
}
