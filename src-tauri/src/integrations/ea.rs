use super::{DetectedGame, PlatformProvider, find_main_exe};
use std::path::PathBuf;

pub struct EaProvider;

impl PlatformProvider for EaProvider {
    fn id(&self) -> &'static str {
        "ea"
    }

    fn detect_installed(&self) -> Vec<DetectedGame> {
        let mut out = Vec::new();
        for base in [r"C:\Program Files\EA Games", r"D:\EA Games", r"C:\Program Files (x86)\Origin Games"] {
            let root = PathBuf::from(base);
            let Ok(entries) = std::fs::read_dir(&root) else { continue; };
            for ent in entries.flatten() {
                let p = ent.path();
                if !p.is_dir() {
                    continue;
                }
                if let Some(exe) = find_main_exe(&p) {
                    let title = p.file_name().and_then(|n| n.to_str()).unwrap_or("EA Game").to_string();
                    out.push(DetectedGame {
                        title,
                        platform: "pc".to_string(),
                        provider: "ea".to_string(),
                        executable_path: exe.to_string_lossy().to_string(),
                        working_dir: p.to_string_lossy().to_string(),
                        steam_appid: None,
                        cover_url: None,
                    });
                }
            }
        }
        out
    }
}
