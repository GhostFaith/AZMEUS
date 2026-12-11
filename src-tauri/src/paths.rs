use std::path::{Path, PathBuf};

/// Centralizes all persistent Windows application data paths under `%APPDATA%\AZMEUS`
/// while also locating legacy workspace data for safe one-time migration.
#[derive(Debug, Clone)]
pub struct AppPaths {
    pub app_data_dir: PathBuf,
    pub db_path: PathBuf,
    pub config_path: PathBuf,
    pub cloud_accounts_path: PathBuf,
    pub oauth_config_path: PathBuf,
    pub pkg_keys_path: PathBuf,
    pub downloads_dir: PathBuf,
    pub saves_backup_dir: PathBuf,
    pub sources_dir: PathBuf,
    pub achievements_cache_dir: PathBuf,
    pub logs_dir: PathBuf,
    pub legacy_root: Option<PathBuf>,
}

impl AppPaths {
    pub fn resolve() -> Self {
        let base_roaming = dirs::config_dir()
            .or_else(|| std::env::var_os("APPDATA").map(PathBuf::from))
            .unwrap_or_else(|| PathBuf::from("."));
        let app_data_dir = base_roaming.join("AZMEUS");

        let default_downloads = dirs::download_dir()
            .map(|d| d.join("AZMEUS"))
            .unwrap_or_else(|| app_data_dir.join("downloads"));

        let legacy_root = find_legacy_root();

        let paths = Self {
            db_path: app_data_dir.join("azmeus.db"),
            config_path: app_data_dir.join("config.json"),
            cloud_accounts_path: app_data_dir.join("cloud_accounts.json"),
            oauth_config_path: app_data_dir.join("oauth_config.json"),
            pkg_keys_path: app_data_dir.join("pkg_keys.json"),
            downloads_dir: default_downloads,
            saves_backup_dir: app_data_dir.join("backups").join("saves"),
            sources_dir: app_data_dir.join("sources_data"),
            achievements_cache_dir: app_data_dir.join("achievements_cache"),
            logs_dir: app_data_dir.join("logs"),
            app_data_dir,
            legacy_root,
        };
        paths.ensure_dirs();
        paths
    }

    pub fn ensure_dirs(&self) {
        let _ = std::fs::create_dir_all(&self.app_data_dir);
        let _ = std::fs::create_dir_all(&self.saves_backup_dir);
        let _ = std::fs::create_dir_all(&self.sources_dir);
        let _ = std::fs::create_dir_all(&self.achievements_cache_dir);
        let _ = std::fs::create_dir_all(&self.logs_dir);
        let _ = std::fs::create_dir_all(&self.downloads_dir);
    }
}

fn find_legacy_root() -> Option<PathBuf> {
    let mut candidates = Vec::new();
    if let Ok(cwd) = std::env::current_dir() {
        candidates.push(cwd.clone());
        if let Some(p) = cwd.parent() {
            candidates.push(p.to_path_buf());
        }
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            candidates.push(dir.to_path_buf());
            if let Some(p1) = dir.parent() {
                candidates.push(p1.to_path_buf());
                if let Some(p2) = p1.parent() {
                    candidates.push(p2.to_path_buf());
                    if let Some(p3) = p2.parent() {
                        candidates.push(p3.to_path_buf());
                    }
                }
            }
        }
    }
    for c in candidates {
        if c.join("library_installations.json").exists()
            || c.join("config.json").exists()
            || c.join("sources.json").exists()
            || c.join("profiles.json").exists()
            || c.join("oauth_config.json").exists()
        {
            return Some(c);
        }
    }
    None
}

/// Validates that a user-provided path is non-empty, not a UNC network path,
/// and not targeting critical Windows OS directories.
pub fn validate_safe_user_path(raw: &str) -> Result<PathBuf, crate::error::AppError> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err(crate::error::AppError::Validation("Path cannot be empty".into()));
    }
    if trimmed.starts_with("\\\\") || trimmed.starts_with("//") {
        return Err(crate::error::AppError::Security("UNC network paths are blocked".into()));
    }
    let p = Path::new(trimmed);
    let lower = trimmed.to_lowercase().replace('/', "\\");
    for forbidden in [
        "c:\\windows\\",
        "c:\\windows",
        "c:\\program files\\windowsapps",
        "c:\\system volume information",
    ] {
        if lower == forbidden || lower.starts_with(&format!("{}\\", forbidden.trim_end_matches('\\'))) {
            return Err(crate::error::AppError::Security(format!(
                "Access to system directory is restricted: {}",
                trimmed
            )));
        }
    }
    Ok(p.to_path_buf())
}
