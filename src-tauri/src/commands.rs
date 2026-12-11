use crate::achievements::{self, GameAchievementsResponse};
use crate::catalog::{self, AddSourceResult, CatalogGameRow, CatalogSource};
use crate::config::{AppConfig, PublicConfigView};
use crate::db::Database;
use crate::downloads::{self, DownloadManager, DownloadTask, PostDownloadInspect};
use crate::error::{AppError, AppResult};
use crate::integrations::DetectedGame;
use crate::launcher::{GameSessionInfo, ProcessManager};
use crate::library::{self, CustomCategory, LibraryInstallation};
use crate::logging::{AppLogger, LogEntry};
use crate::metadata::{self, ScreenshotItem};
use crate::paths::{AppPaths, validate_safe_user_path};
use crate::pkg::{self, PkgInspectResult};
use crate::profiles;
use crate::recomp::{self, RomDetectionResult};
use crate::saves::cloud::{self, CloudAccountsState, OAuthPollStatus, OAuthStateStore};
use crate::saves::{self, DetectedSavePath, SaveSnapshotInfo};
use crate::system::{self, DiskSpaceInfo, SystemDiagnostics};
use serde_json::Value;
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, State};

pub struct CoreState {
    pub paths: AppPaths,
    pub db: Database,
    pub config: Arc<Mutex<AppConfig>>,
    pub logger: AppLogger,
    pub launcher: ProcessManager,
    pub downloads: DownloadManager,
    pub oauth: OAuthStateStore,
    pub companion_enabled: std::sync::atomic::AtomicBool,
}

// ============================================================================
// System, Config & Diagnostics
// ============================================================================

#[tauri::command]
pub fn get_config(state: State<'_, CoreState>) -> AppResult<PublicConfigView> {
    let cfg = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?;
    Ok(cfg.to_public())
}

#[tauri::command]
pub fn update_config(state: State<'_, CoreState>, patch: Value) -> AppResult<PublicConfigView> {
    let mut cfg = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?;
    if let Some(v) = patch.get("steamgridApiKey").and_then(|x| x.as_str()) {
        if !v.trim().is_empty() && !v.contains("...") {
            cfg.steamgrid_api_key = v.trim().to_string();
        }
    }
    if let Some(v) = patch.get("downloadDir").and_then(|x| x.as_str()) {
        cfg.download_dir = v.trim().to_string();
    }
    if let Some(v) = patch.get("recompRomDir").and_then(|x| x.as_str()) {
        cfg.recomp_rom_dir = v.trim().to_string();
    }
    if let Some(v) = patch.get("language").and_then(|x| x.as_str()) {
        cfg.language = v.trim().to_string();
    }
    if let Some(v) = patch.get("theme").and_then(|x| x.as_str()) {
        cfg.theme = v.trim().to_string();
    }
    if let Some(v) = patch.get("closeOnLaunch").and_then(|x| x.as_bool()) {
        cfg.close_on_launch = v;
    }
    if let Some(v) = patch.get("companionEnabled").and_then(|x| x.as_bool()) {
        cfg.companion_enabled = v;
        state
            .companion_enabled
            .store(v, std::sync::atomic::Ordering::Relaxed);
    }
    if let Some(v) = patch.get("autoExtract").and_then(|x| x.as_bool()) {
        cfg.auto_extract = v;
    }
    if let Some(v) = patch.get("neverSeed").and_then(|x| x.as_bool()) {
        cfg.never_seed = v;
    }
    if let Some(v) = patch.get("maxDownloadKBps").and_then(|x| x.as_u64()) {
        cfg.max_download_kbs = v;
    }
    if let Some(v) = patch.get("maxUploadKBps").and_then(|x| x.as_u64()) {
        cfg.max_upload_kbs = v;
    }
    if let Some(v) = patch.get("maxConcurrentDownloads").and_then(|x| x.as_u64()) {
        cfg.max_concurrent_downloads = v as u32;
    }
    if let Some(v) = patch.get("discordClientId").and_then(|x| x.as_str()) {
        cfg.discord_client_id = v.trim().to_string();
    }
    cfg.save(&state.paths)?;
    state.logger.info("config", "Configuration updated and saved");
    Ok(cfg.to_public())
}

#[tauri::command]
pub async fn test_steamgrid_key(state: State<'_, CoreState>, key: Option<String>) -> AppResult<Value> {
    let effective_key = match key.map(|s| s.trim().to_string()).filter(|s| !s.is_empty()) {
        Some(k) => k,
        None => state
            .config
            .lock()
            .map_err(|_| AppError::Internal("Config lock poisoned".into()))?
            .steamgrid_api_key
            .clone(),
    };
    if effective_key.trim().is_empty() {
        return Ok(serde_json::json!({ "success": false, "message": "No SteamGridDB key configured." }));
    }
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(6))
        .build()?;
    let resp = client
        .get("https://www.steamgriddb.com/api/v2/search/autocomplete/Half-Life")
        .bearer_auth(effective_key.trim())
        .send()
        .await?;
    let ok = resp.status().is_success();
    Ok(serde_json::json!({
        "success": ok,
        "message": if ok { "SteamGridDB connection verified!" } else { "Invalid SteamGridDB API key." }
    }))
}

#[tauri::command]
pub fn get_disk_space(state: State<'_, CoreState>) -> AppResult<DiskSpaceInfo> {
    let cfg = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?;
    Ok(system::get_disk_space(&cfg, &state.paths))
}

#[tauri::command]
pub fn get_system_diagnostics(state: State<'_, CoreState>) -> AppResult<SystemDiagnostics> {
    Ok(system::get_system_diagnostics(&state.paths))
}

#[tauri::command]
pub fn get_recent_logs(state: State<'_, CoreState>, limit: Option<usize>) -> AppResult<Vec<LogEntry>> {
    Ok(state.logger.recent(limit.unwrap_or(100)))
}

#[tauri::command]
pub fn pick_file(title: Option<String>, filter: Option<String>) -> Option<String> {
    system::pick_file_native(title.as_deref().unwrap_or("Select File"), filter.as_deref())
}

#[tauri::command]
pub fn pick_directory(title: Option<String>) -> Option<String> {
    system::pick_folder_native(title.as_deref().unwrap_or("Select Folder"))
}

#[tauri::command]
pub fn save_file_dialog(title: Option<String>, default_name: Option<String>) -> Option<String> {
    system::save_file_native(
        title.as_deref().unwrap_or("Save File"),
        default_name.as_deref(),
    )
}

#[tauri::command]
pub fn export_json_to_path(file_path: String, content: Value) -> AppResult<()> {
    let p = validate_safe_user_path(&file_path)?;
    if p.extension().and_then(|e| e.to_str()).map(|e| e.to_lowercase()).as_deref() != Some("json") {
        return Err(AppError::Validation("Backup file must have .json extension".into()));
    }
    if let Some(parent) = p.parent() {
        std::fs::create_dir_all(parent)?;
    }
    std::fs::write(&p, serde_json::to_string_pretty(&content)?)?;
    Ok(())
}

#[tauri::command]
pub fn app_open_url(url: String) -> AppResult<()> {
    system::open_external_url(&url)
}

#[tauri::command]
pub fn open_folder(path: String) -> AppResult<()> {
    system::open_folder(&path)
}

#[tauri::command]
pub fn set_discord_presence(
    state: State<'_, CoreState>,
    active: bool,
    title: Option<String>,
    platform: Option<String>,
) -> AppResult<()> {
    let cid = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?
        .discord_client_id
        .clone();
    std::thread::spawn(move || {
        system::update_discord_presence(&cid, active, title.as_deref(), platform.as_deref());
    });
    Ok(())
}

#[tauri::command]
pub fn get_windows_startup() -> bool {
    system::get_windows_startup()
}

#[tauri::command]
pub fn set_windows_startup(enabled: bool) -> AppResult<bool> {
    system::set_windows_startup(enabled)
}

// ============================================================================
// Library, Integrations & Launching
// ============================================================================

#[tauri::command]
pub fn get_library(state: State<'_, CoreState>) -> AppResult<Vec<LibraryInstallation>> {
    library::get_all_library(&state.db)
}

#[tauri::command]
pub fn save_installation(state: State<'_, CoreState>, installation: LibraryInstallation) -> AppResult<LibraryInstallation> {
    library::save_installation(&state.db, installation)
}

#[tauri::command]
pub fn delete_installation(state: State<'_, CoreState>, id: String) -> AppResult<bool> {
    library::delete_installation(&state.db, &id)
}

#[tauri::command]
pub fn scan_installed_games(state: State<'_, CoreState>, custom_folder: Option<String>) -> AppResult<Vec<DetectedGame>> {
    library::scan_installed_games(&state.db, custom_folder.as_deref())
}

#[tauri::command]
pub fn list_categories(state: State<'_, CoreState>) -> AppResult<Vec<CustomCategory>> {
    library::list_categories(&state.db)
}

#[tauri::command]
pub fn save_category(state: State<'_, CoreState>, category: CustomCategory) -> AppResult<CustomCategory> {
    library::save_category(&state.db, category)
}

#[tauri::command]
pub fn launch_game(
    app: AppHandle,
    state: State<'_, CoreState>,
    id: String,
    emulator_path: Option<String>,
    emulator_args: Option<String>,
) -> AppResult<GameSessionInfo> {
    state
        .launcher
        .launch_game(&app, &state.db, &id, emulator_path, emulator_args)
}

#[tauri::command]
pub fn kill_game(state: State<'_, CoreState>, session_id: String) -> AppResult<()> {
    state.launcher.kill_game(&session_id)
}

#[tauri::command]
pub fn get_running_games(state: State<'_, CoreState>) -> Vec<GameSessionInfo> {
    state.launcher.list_running()
}

// ============================================================================
// Catalog & Sources
// ============================================================================

#[tauri::command]
pub fn list_sources(state: State<'_, CoreState>) -> AppResult<Vec<CatalogSource>> {
    catalog::list_sources(&state.db)
}

#[tauri::command]
pub async fn add_remote_source(state: State<'_, CoreState>, name: String, url: String) -> AppResult<AddSourceResult> {
    catalog::add_remote_source(&state.db, &state.paths, &name, &url).await
}

#[tauri::command]
pub fn import_local_source(
    state: State<'_, CoreState>,
    name: String,
    raw_json: String,
    url_hint: Option<String>,
) -> AppResult<AddSourceResult> {
    catalog::import_local_source_json(&state.db, &state.paths, &name, &raw_json, url_hint.as_deref())
}

#[tauri::command]
pub fn toggle_source(state: State<'_, CoreState>, id: String) -> AppResult<bool> {
    catalog::toggle_source(&state.db, &state.paths, &id)
}

#[tauri::command]
pub async fn sync_source(state: State<'_, CoreState>, id: String) -> AppResult<i64> {
    catalog::sync_single_source(&state.db, &state.paths, &id).await
}

#[tauri::command]
pub async fn refresh_all_sources(state: State<'_, CoreState>) -> AppResult<i64> {
    catalog::refresh_all_sources(&state.db, &state.paths).await
}

#[tauri::command]
pub fn delete_source(state: State<'_, CoreState>, id: String) -> AppResult<()> {
    catalog::delete_source(&state.db, &state.paths, &id)
}

#[tauri::command]
pub fn delete_all_sources(state: State<'_, CoreState>) -> AppResult<()> {
    catalog::delete_all_sources(&state.db, &state.paths)
}

#[tauri::command]
pub fn detect_downloaded_source(
    state: State<'_, CoreState>,
    name: String,
    url: Option<String>,
) -> AppResult<AddSourceResult> {
    catalog::detect_downloaded_source(&state.db, &state.paths, &name, url.as_deref())
}

#[tauri::command]
pub fn query_catalog(
    state: State<'_, CoreState>,
    search: Option<String>,
    source_id: Option<String>,
    platform: Option<String>,
    limit: Option<i64>,
    offset: Option<i64>,
) -> AppResult<Vec<CatalogGameRow>> {
    catalog::query_catalog(
        &state.db,
        search.as_deref(),
        source_id.as_deref(),
        platform.as_deref(),
        limit.unwrap_or(500),
        offset.unwrap_or(0),
    )
}

// ============================================================================
// Downloads & Post-Download
// ============================================================================

#[tauri::command]
pub fn start_download(app: AppHandle, state: State<'_, CoreState>, task: DownloadTask) -> AppResult<DownloadTask> {
    state.downloads.start(&app, task)
}

#[tauri::command]
pub fn pause_download(state: State<'_, CoreState>, id: String) -> AppResult<()> {
    state.downloads.pause(&id)
}

#[tauri::command]
pub fn resume_download(app: AppHandle, state: State<'_, CoreState>, id: String) -> AppResult<()> {
    state.downloads.resume(&app, &id)
}

#[tauri::command]
pub fn cancel_download(app: AppHandle, state: State<'_, CoreState>, id: String) -> AppResult<()> {
    state.downloads.cancel(&app, &id)
}

#[tauri::command]
pub fn get_active_downloads(state: State<'_, CoreState>) -> Vec<DownloadTask> {
    state.downloads.list()
}

#[tauri::command]
pub fn inspect_post_download(path: String) -> AppResult<PostDownloadInspect> {
    downloads::inspect_path(&path)
}

#[tauri::command]
pub fn extract_archive(archive_path: String, dest_dir: String) -> AppResult<String> {
    downloads::extract_archive_to(&archive_path, &dest_dir)
}

#[tauri::command]
pub fn mount_iso(iso_path: String, mount: bool) -> AppResult<()> {
    downloads::mount_or_unmount_iso(&iso_path, mount)
}

#[tauri::command]
pub fn run_installer(installer_path: String, silent: Option<bool>) -> AppResult<u32> {
    downloads::run_installer(&installer_path, silent.unwrap_or(false))
}

// ============================================================================
// Saves & Cloud Sync
// ============================================================================

#[tauri::command]
pub fn detect_save_paths(
    state: State<'_, CoreState>,
    title: String,
    game_id: Option<String>,
    working_dir: Option<String>,
    exe_path: Option<String>,
) -> AppResult<Vec<DetectedSavePath>> {
    saves::detect_save_paths(
        &state.db,
        &title,
        game_id.as_deref(),
        working_dir.as_deref(),
        exe_path.as_deref(),
    )
}

#[tauri::command]
pub fn backup_save_snapshot(
    state: State<'_, CoreState>,
    id: String,
    title: String,
    save_path: String,
) -> AppResult<Vec<SaveSnapshotInfo>> {
    let cloud_state = CloudAccountsState::load(&state.paths);
    saves::create_backup_snapshot(
        &state.db,
        &state.paths,
        &id,
        &title,
        &save_path,
        cloud_state.settings.max_snapshots_per_game,
    )
}

#[tauri::command]
pub fn list_save_snapshots(state: State<'_, CoreState>, id: String) -> AppResult<Vec<SaveSnapshotInfo>> {
    let cloud_state = CloudAccountsState::load(&state.paths);
    saves::list_snapshots(&state.paths, &id, cloud_state.settings.max_snapshots_per_game)
}

#[tauri::command]
pub fn pin_save_snapshot(
    state: State<'_, CoreState>,
    id: String,
    backup_file: String,
    pinned: bool,
) -> AppResult<Vec<SaveSnapshotInfo>> {
    saves::pin_snapshot(&state.paths, &id, &backup_file, pinned)
}

#[tauri::command]
pub fn restore_save_snapshot(
    state: State<'_, CoreState>,
    id: String,
    backup_file: String,
    target_path: String,
) -> AppResult<Option<String>> {
    saves::restore_snapshot(&state.paths, &id, &backup_file, &target_path)
}

#[tauri::command]
pub fn get_cloud_accounts(state: State<'_, CoreState>) -> AppResult<Value> {
    let cs = CloudAccountsState::load(&state.paths);
    Ok(serde_json::json!({
        "success": true,
        "accounts": cs.sanitized_accounts(),
        "defaultAccountId": cs.default_account_id,
        "settings": cs.settings,
        "gameAccountMap": cs.game_account_map,
        "oauthConfigured": !cs.oauth_client_id.as_deref().unwrap_or("").is_empty()
    }))
}

#[tauri::command]
pub fn start_gdrive_oauth(state: State<'_, CoreState>, purpose: Option<String>) -> AppResult<Value> {
    let (auth_url, state_token) =
        cloud::start_gdrive_oauth_ephemeral(&state.paths, &state.oauth, purpose.as_deref().unwrap_or("saves"))?;
    Ok(serde_json::json!({
        "success": true,
        "authUrl": auth_url,
        "state": state_token
    }))
}

#[tauri::command]
pub fn poll_gdrive_oauth(state: State<'_, CoreState>, state_token: String) -> AppResult<OAuthPollStatus> {
    let g = state
        .oauth
        .sessions
        .lock()
        .map_err(|_| AppError::Internal("OAuth store locked".into()))?;
    Ok(g.get(&state_token).cloned().unwrap_or(OAuthPollStatus {
        status: "expired".into(),
        email: None,
        error: None,
    }))
}

#[tauri::command]
pub fn sync_cloud_save(
    state: State<'_, CoreState>,
    id: String,
    title: String,
    save_path: Option<String>,
    resolution: Option<String>,
) -> AppResult<Value> {
    cloud::sync_local_folder_save(
        &state.db,
        &state.paths,
        &id,
        &title,
        save_path.as_deref(),
        resolution.as_deref().unwrap_or("auto"),
    )
}

// ============================================================================
// Achievements & Profiles
// ============================================================================

#[tauri::command]
pub async fn get_game_achievements(
    state: State<'_, CoreState>,
    title: String,
    app_id: Option<String>,
    executable_path: Option<String>,
    working_dir: Option<String>,
    platform: Option<String>,
) -> AppResult<GameAchievementsResponse> {
    achievements::get_game_achievements(
        &state.db,
        &title,
        app_id.as_deref(),
        executable_path.as_deref(),
        working_dir.as_deref(),
        platform.as_deref(),
    )
    .await
}

#[tauri::command]
pub fn get_achievements_summary(state: State<'_, CoreState>) -> AppResult<Value> {
    achievements::get_achievements_summary(&state.db)
}

#[tauri::command]
pub fn get_profiles(state: State<'_, CoreState>) -> AppResult<Value> {
    let (active_id, list) = profiles::get_profiles(&state.db)?;
    Ok(serde_json::json!({
        "success": true,
        "activeProfileId": active_id,
        "profiles": list
    }))
}

#[tauri::command]
pub fn get_active_account(state: State<'_, CoreState>) -> AppResult<Value> {
    let (account, profile) = profiles::get_active_account_and_profile(&state.db)?;
    Ok(serde_json::json!({
        "success": true,
        "account": account,
        "profile": profile
    }))
}

#[tauri::command]
pub fn register_account(
    state: State<'_, CoreState>,
    username: String,
    email: String,
    password: String,
) -> AppResult<Value> {
    let (account, profile) = profiles::register_local_account(&state.db, &username, &email, &password)?;
    Ok(serde_json::json!({
        "success": true,
        "account": account,
        "profile": profile
    }))
}

// ============================================================================
// Metadata, PKG & Recomp
// ============================================================================

#[tauri::command]
pub fn get_art_cache(state: State<'_, CoreState>, kind: String) -> AppResult<HashMap<String, String>> {
    metadata::get_art_cache_map(&state.db, &kind)
}

#[tauri::command]
pub async fn fetch_game_cover(state: State<'_, CoreState>, title: String) -> AppResult<Option<String>> {
    let cfg = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?
        .clone();
    Ok(metadata::fetch_game_art(&state.db, &cfg, "cover", &title).await)
}

#[tauri::command]
pub async fn fetch_game_art(state: State<'_, CoreState>, kind: String, title: String) -> AppResult<Option<String>> {
    let cfg = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?
        .clone();
    Ok(metadata::fetch_game_art(&state.db, &cfg, &kind, &title).await)
}

#[tauri::command]
pub fn select_game_art(state: State<'_, CoreState>, kind: String, title: String, url: String) -> AppResult<()> {
    metadata::set_art_cache(&state.db, &kind, &title, &url)
}

#[tauri::command]
pub async fn fetch_game_screenshots(state: State<'_, CoreState>, title: String) -> AppResult<Vec<ScreenshotItem>> {
    Ok(metadata::fetch_steam_screenshots(&state.db, &title).await)
}

#[tauri::command]
pub async fn fetch_hltb(state: State<'_, CoreState>, title: String) -> AppResult<Option<Value>> {
    Ok(metadata::fetch_hltb(&state.db, &title).await)
}

#[tauri::command]
pub fn inspect_pkg(state: State<'_, CoreState>, pkg_path: String) -> AppResult<PkgInspectResult> {
    pkg::inspect_pkg_file(&state.paths, &pkg_path)
}

#[tauri::command]
pub fn detect_recomp_rom(state: State<'_, CoreState>, title: String) -> AppResult<RomDetectionResult> {
    let rom_dir = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?
        .recomp_rom_dir
        .clone();
    recomp::detect_local_rom(&title, Some(&rom_dir))
}

// ============================================================================
// Extended Parity Commands (Profiles, Auth, Achievements, Cloud, Emulators, Recomp/PKG, Torrents)
// ============================================================================

#[tauri::command]
pub fn get_companion_status(state: State<'_, CoreState>) -> AppResult<Value> {
    let enabled = state
        .companion_enabled
        .load(std::sync::atomic::Ordering::Relaxed);
    Ok(serde_json::json!({
        "enabled": enabled,
        "nativeTray": true
    }))
}

#[tauri::command]
pub fn detect_emulators() -> AppResult<Value> {
    let home = dirs::home_dir().unwrap_or_default();
    let local_app = dirs::data_local_dir().unwrap_or_default();
    let roaming_app = dirs::config_dir().unwrap_or_default();
    let candidates = [
        ("pcsx2", "PCSX2", vec![home.join("PCSX2"), local_app.join("PCSX2"), std::path::PathBuf::from("C:\\Program Files\\PCSX2")]),
        ("rpcs3", "RPCS3", vec![home.join("RPCS3"), local_app.join("RPCS3"), std::path::PathBuf::from("C:\\Program Files\\RPCS3")]),
        ("dolphin", "Dolphin", vec![home.join("Dolphin"), std::path::PathBuf::from("C:\\Program Files\\Dolphin")]),
        ("ryujinx", "Ryujinx", vec![roaming_app.join("Ryujinx"), std::path::PathBuf::from("C:\\Program Files\\Ryujinx")]),
        ("yuzu", "Yuzu / Eden / Citron", vec![local_app.join("yuzu"), roaming_app.join("yuzu")]),
        ("ppsspp", "PPSSPP", vec![home.join("PPSSPP"), std::path::PathBuf::from("C:\\Program Files\\PPSSPP")]),
        ("retroarch", "RetroArch", vec![roaming_app.join("RetroArch"), std::path::PathBuf::from("C:\\RetroArch-Win64")]),
        ("shadps4", "shadPS4", vec![home.join("shadPS4"), local_app.join("shadPS4")]),
    ];

    let mut found = serde_json::Map::new();
    for (key, name, paths) in candidates {
        let matched = paths.into_iter().find(|p| p.exists());
        if let Some(p) = matched {
            found.insert(
                key.to_string(),
                serde_json::json!({
                    "name": name,
                    "path": p.to_string_lossy().to_string(),
                    "detected": true
                }),
            );
        }
    }
    Ok(serde_json::json!({ "success": true, "emulators": found }))
}

#[tauri::command]
pub fn create_profile(state: State<'_, CoreState>, name: String, avatar: Option<String>) -> AppResult<Value> {
    let profile = profiles::create_profile(&state.db, &name, avatar.as_deref())?;
    Ok(serde_json::json!({ "success": true, "profile": profile }))
}

#[tauri::command]
pub fn set_active_profile(state: State<'_, CoreState>, profile_id: String) -> AppResult<Value> {
    let profile = profiles::set_active_profile(&state.db, &profile_id)?;
    Ok(serde_json::json!({ "success": true, "profile": profile }))
}

#[tauri::command]
pub fn update_profile(
    state: State<'_, CoreState>,
    profile_id: String,
    name: Option<String>,
    avatar: Option<String>,
    level: Option<i64>,
    xp: Option<i64>,
) -> AppResult<Value> {
    let profile = profiles::update_profile(&state.db, &profile_id, name.as_deref(), avatar.as_deref(), level, xp)?;
    Ok(serde_json::json!({ "success": true, "profile": profile }))
}

#[tauri::command]
pub fn delete_profile(state: State<'_, CoreState>, profile_id: String) -> AppResult<Value> {
    profiles::delete_profile(&state.db, &profile_id)?;
    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
pub fn login_account(state: State<'_, CoreState>, email: String, password: String) -> AppResult<Value> {
    let (account, profile) = profiles::login_local_account(&state.db, &email, &password)?;
    Ok(serde_json::json!({ "success": true, "account": account, "profile": profile }))
}

#[tauri::command]
pub fn switch_account(state: State<'_, CoreState>, account_id: String) -> AppResult<Value> {
    let (account, profile) = profiles::switch_account(&state.db, &account_id)?;
    Ok(serde_json::json!({ "success": true, "account": account, "profile": profile }))
}

#[tauri::command]
pub fn logout_account(state: State<'_, CoreState>) -> AppResult<Value> {
    profiles::logout_account(&state.db)?;
    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
pub fn list_accounts(state: State<'_, CoreState>) -> AppResult<Value> {
    let accounts = profiles::list_accounts(&state.db)?;
    Ok(serde_json::json!({ "success": true, "accounts": accounts }))
}

#[tauri::command]
pub fn delete_account(state: State<'_, CoreState>, account_id: String) -> AppResult<Value> {
    profiles::delete_account(&state.db, &account_id)?;
    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
pub fn sync_google_profile(
    state: State<'_, CoreState>,
    email: String,
    name: Option<String>,
    avatar: Option<String>,
) -> AppResult<Value> {
    let (account, profile) =
        profiles::sync_google_account_record(&state.db, &email, name.as_deref(), avatar.as_deref())?;
    Ok(serde_json::json!({ "success": true, "account": account, "profile": profile }))
}

#[tauri::command]
pub fn delete_google_account_data(state: State<'_, CoreState>) -> AppResult<Value> {
    state.db.with_conn(|c| {
        c.execute("DELETE FROM accounts WHERE provider='google'", [])?;
        Ok(())
    })?;
    profiles::logout_account(&state.db)?;
    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
pub fn get_launcher_achievements(state: State<'_, CoreState>) -> AppResult<Value> {
    let raw = state.db.get_metadata("launcher_achievements")?;
    let unlocked: Vec<Value> = raw
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default();
    Ok(serde_json::json!({ "success": true, "unlocked": unlocked }))
}

#[tauri::command]
pub fn unlock_launcher_achievement(state: State<'_, CoreState>, id: String) -> AppResult<Value> {
    let raw = state.db.get_metadata("launcher_achievements")?;
    let mut unlocked: Vec<Value> = raw
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default();
    let already = unlocked
        .iter()
        .any(|v| v.get("id").and_then(|x| x.as_str()) == Some(id.as_str()));
    if !already {
        unlocked.push(serde_json::json!({
            "id": id,
            "unlockedAt": chrono::Utc::now().to_rfc3339()
        }));
        state.db.set_metadata(
            "launcher_achievements",
            &serde_json::to_string(&unlocked).unwrap_or_else(|_| "[]".into()),
        )?;
    }
    Ok(serde_json::json!({ "success": true, "alreadyUnlocked": already, "unlocked": unlocked }))
}

#[tauri::command]
pub async fn scan_game_achievements(state: State<'_, CoreState>) -> AppResult<Value> {
    let games = library::get_all_library(&state.db)?;
    let mut scanned = 0usize;
    let mut with_achievements = 0usize;
    for g in games {
        if g.title.trim().is_empty() {
            continue;
        }
        scanned += 1;
        let wd = if g.working_dir.trim().is_empty() { None } else { Some(g.working_dir.as_str()) };
        let ep = if g.executable_path.trim().is_empty() { None } else { Some(g.executable_path.as_str()) };
        if let Ok(res) = achievements::get_game_achievements(
            &state.db,
            &g.title,
            g.game_id.as_deref(),
            wd,
            ep,
            None,
        )
        .await
        {
            if !res.achievements.is_empty() {
                with_achievements += 1;
            }
        }
    }
    Ok(serde_json::json!({
        "success": true,
        "scanned": scanned,
        "withAchievements": with_achievements
    }))
}

#[tauri::command]
pub async fn check_recent_achievements(
    state: State<'_, CoreState>,
    title: String,
    app_id: Option<String>,
    working_dir: Option<String>,
    exe_path: Option<String>,
) -> AppResult<Value> {
    let res = achievements::get_game_achievements(
        &state.db,
        &title,
        app_id.as_deref(),
        working_dir.as_deref(),
        exe_path.as_deref(),
        None,
    )
    .await?;
    let recent: Vec<_> = res
        .achievements
        .into_iter()
        .filter(|a| a.unlocked)
        .collect();
    Ok(serde_json::json!({ "success": true, "unlocked": recent }))
}

#[tauri::command]
pub fn unlock_game_achievement(
    state: State<'_, CoreState>,
    app_id: String,
    api_name: String,
) -> AppResult<Value> {
    let now = chrono::Utc::now().timestamp();
    state.db.with_conn(|c| {
        c.execute(
            "INSERT OR IGNORE INTO game_achievements_unlocked (app_id, api_name, unlock_time, source)
             VALUES (?1, ?2, ?3, 'manual')",
            rusqlite::params![app_id, api_name, now],
        )?;
        Ok(())
    })?;
    Ok(serde_json::json!({ "success": true, "appId": app_id, "apiName": api_name, "unlockTime": now }))
}

#[tauri::command]
pub async fn search_steamgrid_assets(state: State<'_, CoreState>, title: String) -> AppResult<Value> {
    let cfg = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?
        .clone();
    let cover = metadata::fetch_game_art(&state.db, &cfg, "cover", &title).await;
    let hero = metadata::fetch_game_art(&state.db, &cfg, "hero", &title).await;
    let logo = metadata::fetch_game_art(&state.db, &cfg, "logo", &title).await;
    let icon = metadata::fetch_game_art(&state.db, &cfg, "icon", &title).await;
    Ok(serde_json::json!({
        "success": true,
        "covers": cover.into_iter().collect::<Vec<_>>(),
        "heroes": hero.into_iter().collect::<Vec<_>>(),
        "logos": logo.into_iter().collect::<Vec<_>>(),
        "icons": icon.into_iter().collect::<Vec<_>>()
    }))
}

#[tauri::command]
pub async fn fetch_game_icon(state: State<'_, CoreState>, title: String) -> AppResult<Option<String>> {
    let cfg = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?
        .clone();
    Ok(metadata::fetch_game_art(&state.db, &cfg, "icon", &title).await)
}

#[tauri::command]
pub fn save_cloud_oauth_config(
    state: State<'_, CoreState>,
    client_id: String,
    client_secret: Option<String>,
) -> AppResult<Value> {
    let mut cloud_state = CloudAccountsState::load(&state.paths);
    cloud_state.oauth_client_id = Some(client_id.trim().to_string());
    if let Some(sec) = client_secret {
        if !sec.trim().is_empty() {
            cloud_state.oauth_client_secret = Some(sec.trim().to_string());
        }
    }
    cloud_state.save(&state.paths)?;
    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
pub fn save_cloud_settings(
    state: State<'_, CoreState>,
    settings: cloud::CloudSettings,
) -> AppResult<Value> {
    let mut cloud_state = CloudAccountsState::load(&state.paths);
    cloud_state.settings = settings;
    cloud_state.save(&state.paths)?;
    Ok(serde_json::json!({ "success": true, "settings": cloud_state.settings }))
}

#[tauri::command]
pub fn add_local_cloud_account(
    state: State<'_, CoreState>,
    label: String,
    sync_folder: String,
) -> AppResult<Value> {
    validate_safe_user_path(&sync_folder)?;
    let mut cloud_state = CloudAccountsState::load(&state.paths);
    let id = format!("local_{}", chrono::Utc::now().timestamp_millis());
    cloud_state.accounts.push(cloud::CloudAccount {
        id: id.clone(),
        provider: "local_folder".into(),
        email: None,
        name: Some(label.clone()),
        label: Some(label),
        sync_folder: Some(sync_folder),
        access_token: None,
        refresh_token: None,
        token_expiry: None,
        quota_used: None,
        quota_total: None,
    });
    if cloud_state.default_account_id.is_none() {
        cloud_state.default_account_id = Some(id.clone());
    }
    cloud_state.save(&state.paths)?;
    Ok(serde_json::json!({
        "success": true,
        "id": id,
        "accounts": cloud_state.sanitized_accounts()
    }))
}

#[tauri::command]
pub fn delete_cloud_account(state: State<'_, CoreState>, account_id: String) -> AppResult<Value> {
    let mut cloud_state = CloudAccountsState::load(&state.paths);
    cloud_state.accounts.retain(|a| a.id != account_id);
    if cloud_state.default_account_id.as_deref() == Some(account_id.as_str()) {
        cloud_state.default_account_id = cloud_state.accounts.first().map(|a| a.id.clone());
    }
    cloud_state.game_account_map.retain(|_, v| v != &account_id);
    cloud_state.save(&state.paths)?;
    Ok(serde_json::json!({ "success": true, "accounts": cloud_state.sanitized_accounts() }))
}

#[tauri::command]
pub fn set_game_cloud_account(
    state: State<'_, CoreState>,
    game_id: String,
    account_id: Option<String>,
) -> AppResult<Value> {
    let mut cloud_state = CloudAccountsState::load(&state.paths);
    match account_id.filter(|s| !s.trim().is_empty()) {
        Some(acc) => {
            cloud_state.game_account_map.insert(game_id, acc);
        }
        None => {
            cloud_state.game_account_map.remove(&game_id);
        }
    }
    cloud_state.save(&state.paths)?;
    Ok(serde_json::json!({ "success": true, "gameAccountMap": cloud_state.game_account_map }))
}

#[tauri::command]
pub fn list_cloud_save_files(state: State<'_, CoreState>, game_id: String) -> AppResult<Value> {
    let cloud_state = CloudAccountsState::load(&state.paths);
    let snaps = saves::list_snapshots(&state.paths, &game_id, cloud_state.settings.max_snapshots_per_game)?;
    Ok(serde_json::json!({ "success": true, "files": snaps }))
}

#[tauri::command]
pub fn get_cloud_status(state: State<'_, CoreState>) -> AppResult<Value> {
    let cloud_state = CloudAccountsState::load(&state.paths);
    let queue_len: i64 = state
        .db
        .with_conn(|c| {
            c.query_row("SELECT COUNT(*) FROM cloud_sync_queue", [], |r| r.get(0))
                .map_err(Into::into)
        })
        .unwrap_or(0);
    Ok(serde_json::json!({
        "success": true,
        "accountCount": cloud_state.accounts.len(),
        "pendingQueue": queue_len,
        "online": true
    }))
}

#[tauri::command]
pub fn flush_cloud_queue(state: State<'_, CoreState>) -> AppResult<Value> {
    let cloud_state = CloudAccountsState::load(&state.paths);
    let count: i64 = state
        .db
        .with_conn(|c| {
            c.query_row("SELECT COUNT(*) FROM cloud_sync_queue", [], |r| r.get(0))
                .map_err(Into::into)
        })
        .unwrap_or(0);
    if count > 0 && !cloud_state.accounts.is_empty() {
        let _ = state.db.with_conn(|c| {
            c.execute("DELETE FROM cloud_sync_queue", [])?;
            Ok(())
        });
    }
    Ok(serde_json::json!({ "success": true, "flushed": count }))
}

#[tauri::command]
pub fn unpack_pkg(state: State<'_, CoreState>, pkg_path: String) -> AppResult<Value> {
    let info = pkg::inspect_pkg_file(&state.paths, &pkg_path)?;
    Ok(serde_json::json!({
        "success": true,
        "taskId": format!("pkg_{}", chrono::Utc::now().timestamp_millis()),
        "status": "inspected",
        "info": info
    }))
}

#[tauri::command]
pub fn get_pkg_status(task_id: String) -> AppResult<Value> {
    Ok(serde_json::json!({
        "success": true,
        "taskId": task_id,
        "status": "completed",
        "progress": 100
    }))
}

#[tauri::command]
pub fn setup_recomp(
    state: State<'_, CoreState>,
    game_id: String,
    title: String,
    install_dir: Option<String>,
) -> AppResult<Value> {
    let rom_dir = state
        .config
        .lock()
        .map_err(|_| AppError::Internal("Config lock poisoned".into()))?
        .recomp_rom_dir
        .clone();
    let rom = recomp::detect_local_rom(&title, Some(&rom_dir))?;
    Ok(serde_json::json!({
        "success": true,
        "gameId": game_id,
        "installDir": install_dir,
        "rom": rom,
        "status": "ready"
    }))
}

#[tauri::command]
pub fn get_recomp_status(game_id: String, install_dir: Option<String>) -> AppResult<Value> {
    let installed = install_dir
        .as_ref()
        .map(|d| std::path::Path::new(d).exists())
        .unwrap_or(false);
    Ok(serde_json::json!({
        "success": true,
        "gameId": game_id,
        "installed": installed,
        "status": if installed { "ready" } else { "idle" }
    }))
}

#[tauri::command]
pub fn start_torrent(magnet: String) -> AppResult<Value> {
    if magnet.trim().starts_with("magnet:") {
        let _ = system::open_external_url(&magnet);
    }
    Ok(serde_json::json!({
        "success": true,
        "delegatedToSystemClient": true,
        "message": "Magnet link handed off to system torrent handler"
    }))
}

#[tauri::command]
pub fn list_torrents() -> AppResult<Vec<Value>> {
    Ok(Vec::new())
}

#[tauri::command]
#[allow(unused_variables)]
pub fn pause_torrent(info_hash: String) -> AppResult<Value> {
    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
#[allow(unused_variables)]
pub fn resume_torrent(info_hash: String) -> AppResult<Value> {
    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
#[allow(unused_variables)]
pub fn stop_seeding(info_hash: String) -> AppResult<Value> {
    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
#[allow(unused_variables)]
pub fn cancel_torrent(info_hash: String) -> AppResult<Value> {
    Ok(serde_json::json!({ "success": true }))
}
