use crate::error::AppResult;
use crate::paths::AppPaths;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    #[serde(default)]
    pub steamgrid_api_key: String,
    #[serde(default)]
    pub download_dir: String,
    #[serde(default)]
    pub recomp_rom_dir: String,
    #[serde(default = "default_language")]
    pub language: String,
    #[serde(default = "default_theme")]
    pub theme: String,
    #[serde(default)]
    pub close_on_launch: bool,
    #[serde(default)]
    pub companion_enabled: bool,
    #[serde(default = "default_true")]
    pub auto_extract: bool,
    #[serde(default)]
    pub never_seed: bool,
    #[serde(default)]
    pub max_download_kbs: u64,
    #[serde(default)]
    pub max_upload_kbs: u64,
    #[serde(default = "default_concurrency")]
    pub max_concurrent_downloads: u32,
    #[serde(default)]
    pub discord_client_id: String,
    #[serde(default)]
    pub emulators: HashMap<String, EmulatorConfigEntry>,
    #[serde(default)]
    pub account_sync_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct EmulatorConfigEntry {
    #[serde(default)]
    pub path: String,
    #[serde(default)]
    pub args: String,
}

fn default_language() -> String {
    "en-US".to_string()
}
fn default_theme() -> String {
    "azmeus-v2".to_string()
}
fn default_true() -> bool {
    true
}
fn default_concurrency() -> u32 {
    3
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            steamgrid_api_key: String::new(),
            download_dir: String::new(),
            recomp_rom_dir: String::new(),
            language: default_language(),
            theme: default_theme(),
            close_on_launch: false,
            companion_enabled: false,
            auto_extract: true,
            never_seed: false,
            max_download_kbs: 0,
            max_upload_kbs: 0,
            max_concurrent_downloads: 3,
            discord_client_id: String::new(),
            emulators: HashMap::new(),
            account_sync_at: None,
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicConfigView {
    pub has_steamgrid_key: bool,
    pub masked_key: String,
    pub is_custom_key: bool,
    pub download_dir: String,
    pub recomp_rom_dir: String,
    pub language: String,
    pub theme: String,
    pub close_on_launch: bool,
    pub companion_enabled: bool,
    pub auto_extract: bool,
    pub never_seed: bool,
    pub max_download_kbs: u64,
    pub max_upload_kbs: u64,
    pub max_concurrent_downloads: u32,
    pub discord_client_id: String,
    pub emulators: HashMap<String, EmulatorConfigEntry>,
}

impl AppConfig {
    pub fn load(paths: &AppPaths) -> Self {
        if paths.config_path.exists() {
            if let Ok(raw) = std::fs::read_to_string(&paths.config_path) {
                if let Ok(mut cfg) = serde_json::from_str::<AppConfig>(&raw) {
                    if cfg.download_dir.trim().is_empty() {
                        cfg.download_dir = paths.downloads_dir.to_string_lossy().to_string();
                    }
                    return cfg;
                }
            }
        }
        // Fallback: migrate from legacy config.json if present
        if let Some(legacy) = &paths.legacy_root {
            let legacy_cfg = legacy.join("config.json");
            if legacy_cfg.exists() {
                if let Ok(raw) = std::fs::read_to_string(&legacy_cfg) {
                    if let Ok(mut cfg) = serde_json::from_str::<AppConfig>(&raw) {
                        if cfg.download_dir.trim().is_empty() {
                            cfg.download_dir = paths.downloads_dir.to_string_lossy().to_string();
                        }
                        let _ = cfg.save(paths);
                        return cfg;
                    }
                }
            }
        }
        let mut cfg = Self::default();
        cfg.download_dir = paths.downloads_dir.to_string_lossy().to_string();
        let _ = cfg.save(paths);
        cfg
    }

    pub fn save(&self, paths: &AppPaths) -> AppResult<()> {
        if let Some(parent) = paths.config_path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let json = serde_json::to_string_pretty(self)?;
        std::fs::write(&paths.config_path, json)?;
        Ok(())
    }

    pub fn to_public(&self) -> PublicConfigView {
        let trimmed = self.steamgrid_api_key.trim();
        let has_key = !trimmed.is_empty();
        let masked = if trimmed.len() > 8 {
            format!("{}...{}", &trimmed[..4], &trimmed[trimmed.len() - 4..])
        } else if has_key {
            "********".to_string()
        } else {
            String::new()
        };
        PublicConfigView {
            has_steamgrid_key: has_key,
            masked_key: masked,
            is_custom_key: has_key,
            download_dir: self.download_dir.clone(),
            recomp_rom_dir: self.recomp_rom_dir.clone(),
            language: self.language.clone(),
            theme: self.theme.clone(),
            close_on_launch: self.close_on_launch,
            companion_enabled: self.companion_enabled,
            auto_extract: self.auto_extract,
            never_seed: self.never_seed,
            max_download_kbs: self.max_download_kbs,
            max_upload_kbs: self.max_upload_kbs,
            max_concurrent_downloads: self.max_concurrent_downloads,
            discord_client_id: self.discord_client_id.clone(),
            emulators: self.emulators.clone(),
        }
    }
}

pub fn copy_legacy_file_if_missing(paths: &AppPaths, filename: &str, dest: &Path) {
    if dest.exists() {
        return;
    }
    if let Some(legacy) = &paths.legacy_root {
        let src = legacy.join(filename);
        if src.exists() {
            if let Some(parent) = dest.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            let _ = std::fs::copy(&src, dest);
        }
    }
}
