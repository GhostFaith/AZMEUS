use super::{DetectedGame, PlatformProvider, find_main_exe};
use std::path::{Path, PathBuf};

pub struct ManualProvider;

impl PlatformProvider for ManualProvider {
    fn id(&self) -> &'static str {
        "manual"
    }

    fn detect_installed(&self) -> Vec<DetectedGame> {
        let mut out = Vec::new();
        for dir in [r"C:\Games", r"D:\Games", r"E:\Games"] {
            let p = Path::new(dir);
            if p.exists() {
                out.extend(scan_directory_shallow(p, "pc", "manual", 2));
            }
        }
        out
    }
}

pub fn scan_directory_shallow(root: &Path, platform: &str, provider: &str, max_depth: usize) -> Vec<DetectedGame> {
    let mut out = Vec::new();
    scan_rec(root, platform, provider, 0, max_depth, &mut out);
    out
}

fn scan_rec(
    dir: &Path,
    platform: &str,
    provider: &str,
    depth: usize,
    max_depth: usize,
    out: &mut Vec<DetectedGame>,
) {
    if depth > max_depth || !dir.exists() || !dir.is_dir() {
        return;
    }
    if depth > 0 {
        if let Some(exe) = find_main_exe(dir) {
            let title = dir
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("Game")
                .to_string();
            out.push(DetectedGame {
                title,
                platform: platform.to_string(),
                provider: provider.to_string(),
                executable_path: exe.to_string_lossy().to_string(),
                working_dir: dir.to_string_lossy().to_string(),
                steam_appid: None,
                cover_url: None,
            });
            return;
        }
    }
    if depth == max_depth {
        return;
    }
    let Ok(entries) = std::fs::read_dir(dir) else { return; };
    for ent in entries.flatten() {
        let p: PathBuf = ent.path();
        if p.is_dir() {
            let name = p.file_name().and_then(|n| n.to_str()).unwrap_or("").to_lowercase();
            if ["windows", "program files", "appdata", "temp", "$recycle.bin", "recomplaucher", "recomp"]
                .iter()
                .any(|skip| name == *skip)
            {
                continue;
            }
            scan_rec(&p, platform, provider, depth + 1, max_depth, out);
        }
    }
}
