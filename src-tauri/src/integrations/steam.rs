use super::{DetectedGame, PlatformProvider, find_main_exe, reg_query_value};
use std::path::PathBuf;

pub struct SteamProvider;

impl PlatformProvider for SteamProvider {
    fn id(&self) -> &'static str {
        "steam"
    }

    fn detect_installed(&self) -> Vec<DetectedGame> {
        let mut out = Vec::new();
        let mut steam_roots = Vec::new();

        if let Some(p) = reg_query_value(r"HKCU\Software\Valve\Steam", "SteamPath")
            .or_else(|| reg_query_value(r"HKLM\SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath"))
        {
            steam_roots.push(PathBuf::from(p));
        }
        for fallback in [
            r"C:\Program Files (x86)\Steam",
            r"C:\Program Files\Steam",
            r"D:\Steam",
            r"D:\SteamLibrary",
            r"E:\SteamLibrary",
        ] {
            let pb = PathBuf::from(fallback);
            if pb.exists() && !steam_roots.iter().any(|r| r.to_string_lossy().eq_ignore_ascii_case(&pb.to_string_lossy())) {
                steam_roots.push(pb);
            }
        }

        let mut library_dirs = Vec::new();
        for root in &steam_roots {
            let apps = root.join("steamapps");
            if apps.exists() {
                library_dirs.push(apps.clone());
                let vdf = apps.join("libraryfolders.vdf");
                if let Ok(text) = std::fs::read_to_string(&vdf) {
                    for line in text.lines() {
                        let trimmed = line.trim();
                        if trimmed.starts_with("\"path\"") {
                            let parts: Vec<&str> = trimmed.split('"').collect();
                            if parts.len() >= 4 {
                                let lib_path = PathBuf::from(parts[3].replace("\\\\", "\\")).join("steamapps");
                                if lib_path.exists() && !library_dirs.contains(&lib_path) {
                                    library_dirs.push(lib_path);
                                }
                            }
                        }
                    }
                }
            }
        }

        for lib in library_dirs {
            let Ok(entries) = std::fs::read_dir(&lib) else { continue; };
            for ent in entries.flatten() {
                let p = ent.path();
                let fname = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
                if !fname.starts_with("appmanifest_") || !fname.ends_with(".acf") {
                    continue;
                }
                let Ok(acf) = std::fs::read_to_string(&p) else { continue; };
                let appid = extract_acf_field(&acf, "appid");
                let name = extract_acf_field(&acf, "name");
                let installdir = extract_acf_field(&acf, "installdir");

                if let (Some(title), Some(dir_name)) = (name, installdir) {
                    // Skip Steamworks Common Redistributables
                    if appid.as_deref() == Some("228980") {
                        continue;
                    }
                    let game_dir = lib.join("common").join(&dir_name);
                    if let Some(exe) = find_main_exe(&game_dir) {
                        out.push(DetectedGame {
                            title,
                            platform: "pc".to_string(),
                            provider: "steam".to_string(),
                            executable_path: exe.to_string_lossy().to_string(),
                            working_dir: game_dir.to_string_lossy().to_string(),
                            steam_appid: appid,
                            cover_url: None,
                        });
                    }
                }
            }
        }

        out
    }
}

fn extract_acf_field(text: &str, key: &str) -> Option<String> {
    let needle = format!("\"{}\"", key);
    for line in text.lines() {
        let trimmed = line.trim();
        if trimmed.to_lowercase().starts_with(&needle) {
            let parts: Vec<&str> = trimmed.split('"').collect();
            if parts.len() >= 4 {
                let val = parts[3].trim();
                if !val.is_empty() {
                    return Some(val.to_string());
                }
            }
        }
    }
    None
}
