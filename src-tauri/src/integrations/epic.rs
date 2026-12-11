use super::{DetectedGame, PlatformProvider};
use serde_json::Value;
use std::path::PathBuf;

pub struct EpicProvider;

impl PlatformProvider for EpicProvider {
    fn id(&self) -> &'static str {
        "epic"
    }

    fn detect_installed(&self) -> Vec<DetectedGame> {
        let mut out = Vec::new();
        let program_data = std::env::var("ProgramData").unwrap_or_else(|_| r"C:\ProgramData".into());
        let manifests_dir = PathBuf::from(program_data)
            .join("Epic")
            .join("EpicGamesLauncher")
            .join("Data")
            .join("Manifests");

        let Ok(entries) = std::fs::read_dir(&manifests_dir) else {
            return out;
        };

        for ent in entries.flatten() {
            let p = ent.path();
            if p.extension().and_then(|e| e.to_str()) != Some("item") {
                continue;
            }
            let Ok(raw) = std::fs::read_to_string(&p) else { continue; };
            let Ok(json) = serde_json::from_str::<Value>(&raw) else { continue; };

            let title = json.get("DisplayName").and_then(|v| v.as_str()).unwrap_or("").trim();
            let install_loc = json.get("InstallLocation").and_then(|v| v.as_str()).unwrap_or("").trim();
            let launch_exe = json.get("LaunchExecutable").and_then(|v| v.as_str()).unwrap_or("").trim();
            if title.is_empty() || install_loc.is_empty() {
                continue;
            }

            let exe_path = if !launch_exe.is_empty() {
                PathBuf::from(install_loc).join(launch_exe)
            } else {
                continue;
            };
            if exe_path.exists() {
                out.push(DetectedGame {
                    title: title.to_string(),
                    platform: "pc".to_string(),
                    provider: "epic".to_string(),
                    executable_path: exe_path.to_string_lossy().to_string(),
                    working_dir: install_loc.to_string(),
                    steam_appid: None,
                    cover_url: None,
                });
            }
        }
        out
    }
}
