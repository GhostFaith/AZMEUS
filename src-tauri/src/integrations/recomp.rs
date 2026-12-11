use super::{DetectedGame, PlatformProvider};
use serde_json::Value;
use std::path::PathBuf;

pub struct RecompProvider;

impl PlatformProvider for RecompProvider {
    fn id(&self) -> &'static str {
        "recomp"
    }

    fn detect_installed(&self) -> Vec<DetectedGame> {
        let mut out = Vec::new();
        let user_prof = std::env::var("USERPROFILE").unwrap_or_default();
        let mut candidates = vec![
            PathBuf::from(r"C:\Games\RecompLauncher\library.json"),
            PathBuf::from(r"D:\Games\RecompLauncher\library.json"),
        ];
        if !user_prof.is_empty() {
            candidates.push(PathBuf::from(&user_prof).join("Games").join("RecompLauncher").join("library.json"));
        }

        for lib_path in candidates {
            if !lib_path.exists() {
                continue;
            }
            let Ok(raw) = std::fs::read_to_string(&lib_path) else { continue; };
            let Ok(Value::Array(items)) = serde_json::from_str::<Value>(&raw) else { continue; };
            for item in items {
                let title = item.get("title").or_else(|| item.get("name")).and_then(|v| v.as_str()).unwrap_or("").trim();
                let exe = item.get("executable_path").or_else(|| item.get("exePath")).and_then(|v| v.as_str()).unwrap_or("").trim();
                if title.is_empty() || exe.is_empty() || !PathBuf::from(exe).exists() {
                    continue;
                }
                let wd = item
                    .get("working_dir")
                    .and_then(|v| v.as_str())
                    .map(String::from)
                    .unwrap_or_else(|| PathBuf::from(exe).parent().map(|p| p.to_string_lossy().to_string()).unwrap_or_default());
                out.push(DetectedGame {
                    title: title.to_string(),
                    platform: "recomp".to_string(),
                    provider: "recomp".to_string(),
                    executable_path: exe.to_string(),
                    working_dir: wd,
                    steam_appid: None,
                    cover_url: item.get("cover_url").and_then(|v| v.as_str()).map(String::from),
                });
            }
        }
        out
    }
}
