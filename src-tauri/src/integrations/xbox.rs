use super::{DetectedGame, PlatformProvider, find_main_exe};
use std::path::PathBuf;

pub struct XboxProvider;

impl PlatformProvider for XboxProvider {
    fn id(&self) -> &'static str {
        "xbox"
    }

    fn detect_installed(&self) -> Vec<DetectedGame> {
        let mut out = Vec::new();
        for base in [r"C:\XboxGames", r"D:\XboxGames", r"E:\XboxGames"] {
            let root = PathBuf::from(base);
            let Ok(entries) = std::fs::read_dir(&root) else { continue; };
            for ent in entries.flatten() {
                let p = ent.path();
                if !p.is_dir() {
                    continue;
                }
                let content_dir = p.join("Content");
                let scan_dir = if content_dir.exists() { content_dir } else { p.clone() };
                if let Some(exe) = find_main_exe(&scan_dir) {
                    let title = p.file_name().and_then(|n| n.to_str()).unwrap_or("Xbox Game").to_string();
                    out.push(DetectedGame {
                        title,
                        platform: "pc".to_string(),
                        provider: "xbox".to_string(),
                        executable_path: exe.to_string_lossy().to_string(),
                        working_dir: scan_dir.to_string_lossy().to_string(),
                        steam_appid: None,
                        cover_url: None,
                    });
                }
            }
        }
        out
    }
}
