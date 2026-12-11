use super::{DetectedGame, PlatformProvider, find_main_exe, reg_query_value};
use std::path::PathBuf;

pub struct GogProvider;

impl PlatformProvider for GogProvider {
    fn id(&self) -> &'static str {
        "gog"
    }

    fn detect_installed(&self) -> Vec<DetectedGame> {
        let mut out = Vec::new();
        #[cfg(target_os = "windows")]
        {
            use std::os::windows::process::CommandExt;
            use std::process::Command;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            for root in [
                r"HKLM\SOFTWARE\WOW6432Node\GOG.com\Games",
                r"HKLM\SOFTWARE\GOG.com\Games",
            ] {
                if let Ok(res) = Command::new("reg")
                    .args(["query", root])
                    .creation_flags(CREATE_NO_WINDOW)
                    .output()
                {
                    if !res.status.success() {
                        continue;
                    }
                    let text = String::from_utf8_lossy(&res.stdout);
                    for line in text.lines().map(str::trim).filter(|l| l.starts_with("HKEY_")) {
                        let name = reg_query_value(line, "gameName");
                        let dir = reg_query_value(line, "path");
                        let exe = reg_query_value(line, "exe");
                        if let (Some(title), Some(work)) = (name, dir) {
                            let exe_pb = exe
                                .map(PathBuf::from)
                                .filter(|p| p.exists())
                                .or_else(|| find_main_exe(&PathBuf::from(&work)));
                            if let Some(ep) = exe_pb {
                                out.push(DetectedGame {
                                    title,
                                    platform: "pc".to_string(),
                                    provider: "gog".to_string(),
                                    executable_path: ep.to_string_lossy().to_string(),
                                    working_dir: work,
                                    steam_appid: None,
                                    cover_url: None,
                                });
                            }
                        }
                    }
                }
            }
        }
        out
    }
}
