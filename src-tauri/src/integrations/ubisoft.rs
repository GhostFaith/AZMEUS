use super::{DetectedGame, PlatformProvider, find_main_exe, reg_query_value};
use std::path::PathBuf;

pub struct UbisoftProvider;

impl PlatformProvider for UbisoftProvider {
    fn id(&self) -> &'static str {
        "ubisoft"
    }

    fn detect_installed(&self) -> Vec<DetectedGame> {
        let mut out = Vec::new();
        #[cfg(target_os = "windows")]
        {
            use std::os::windows::process::CommandExt;
            use std::process::Command;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            for root in [
                r"HKLM\SOFTWARE\WOW6432Node\Ubisoft\Launcher\Installs",
                r"HKLM\SOFTWARE\Ubisoft\Launcher\Installs",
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
                        if let Some(dir) = reg_query_value(line, "InstallDir") {
                            let pb = PathBuf::from(dir.trim_end_matches(&['\\', '/'][..]));
                            if let Some(exe) = find_main_exe(&pb) {
                                let title = pb
                                    .file_name()
                                    .and_then(|n| n.to_str())
                                    .unwrap_or("Ubisoft Game")
                                    .to_string();
                                out.push(DetectedGame {
                                    title,
                                    platform: "pc".to_string(),
                                    provider: "ubisoft".to_string(),
                                    executable_path: exe.to_string_lossy().to_string(),
                                    working_dir: pb.to_string_lossy().to_string(),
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
