pub mod achievements;
pub mod catalog;
pub mod commands;
pub mod config;
pub mod db;
pub mod downloads;
pub mod error;
pub mod integrations;
pub mod launcher;
pub mod library;
pub mod logging;
pub mod metadata;
pub mod paths;
pub mod pkg;
pub mod profiles;
pub mod recomp;
pub mod saves;
pub mod system;
#[cfg(test)]
mod tests;

use commands::CoreState;
use config::AppConfig;
use db::Database;
use downloads::DownloadManager;
use launcher::ProcessManager;
use logging::AppLogger;
use paths::AppPaths;
use saves::cloud::OAuthStateStore;
use std::sync::{Arc, Mutex, atomic::Ordering};
use tauri::{AppHandle, Manager};

static COMPANION_HIBERNATED: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
static LAST_WEBVIEW_URL: std::sync::OnceLock<Mutex<Option<String>>> = std::sync::OnceLock::new();

#[tauri::command]
fn app_minimize(window: tauri::Window) {
    let _ = window.minimize();
}

#[tauri::command]
fn app_start_dragging(window: tauri::Window) {
    let _ = window.start_dragging();
}

#[tauri::command]
fn app_toggle_maximize(window: tauri::Window) -> bool {
    let is_max = window.is_maximized().unwrap_or(false);
    if is_max {
        let _ = window.unmaximize();
    } else {
        let _ = window.maximize();
    }
    !is_max
}

#[tauri::command]
fn app_is_maximized(window: tauri::Window) -> bool {
    window.is_maximized().unwrap_or(false)
}

#[tauri::command]
fn app_set_fullscreen(window: tauri::Window, fullscreen: bool) {
    let _ = window.set_fullscreen(fullscreen);
}

#[tauri::command]
fn app_close(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
fn app_hide_to_tray(app: AppHandle) {
    hibernate_to_companion(&app);
}

#[tauri::command]
fn app_show_from_tray(app: AppHandle) {
    restore_from_companion(&app);
}

#[tauri::command]
fn set_companion_mode(app: AppHandle, state: tauri::State<'_, CoreState>, enabled: bool) {
    state.companion_enabled.store(enabled, Ordering::Relaxed);
    if let Some(tray) = app.tray_by_id("azmeus_tray") {
        let tip = if enabled {
            "AZMEUS Companion"
        } else {
            "AZMEUS Gaming Vault & Launcher"
        };
        let _ = tray.set_tooltip(Some(tip));
    }
}

fn hibernate_to_companion(app_handle: &AppHandle) {
    if let Some(win) = app_handle.get_webview_window("main") {
        if let Ok(cur_url) = win.url() {
            let s = cur_url.to_string();
            if s != "about:blank" {
                let lock_ref = LAST_WEBVIEW_URL.get_or_init(|| Mutex::new(None));
                if let Ok(mut lock) = lock_ref.lock() {
                    *lock = Some(s);
                }
            }
        }
        let _ = win.hide();
        COMPANION_HIBERNATED.store(true, Ordering::Relaxed);
        let _ = win.eval("window.location.replace('about:blank')");
    }
}

fn restore_from_companion(app_handle: &AppHandle) {
    if let Some(win) = app_handle.get_webview_window("main") {
        if COMPANION_HIBERNATED.swap(false, Ordering::Relaxed) {
            let target_url = LAST_WEBVIEW_URL
                .get()
                .and_then(|m| m.lock().ok())
                .and_then(|g| g.clone())
                .unwrap_or_else(|| "http://tauri.localhost/".to_string());
            let escaped = serde_json::to_string(&target_url).unwrap_or_else(|_| "\"http://tauri.localhost/\"".into());
            let _ = win.eval(&format!("window.location.replace({})", escaped));
        }
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

pub fn run() {
    #[cfg(target_os = "windows")]
    unsafe {
        #[link(name = "user32")]
        extern "system" {
            fn DisableProcessWindowsGhosting();
        }
        DisableProcessWindowsGhosting();
    }

    let paths = AppPaths::resolve();
    let logger = AppLogger::new(&paths.logs_dir);
    logger.info("boot", format!("Starting AZMEUS v2.0 (AppData: {})", paths.app_data_dir.display()));

    let config = AppConfig::load(&paths);
    let companion_init = config.companion_enabled;
    let db = Database::open(&paths, &logger).expect("Failed to initialize SQLite database");

    let state = CoreState {
        paths,
        db,
        config: Arc::new(Mutex::new(config)),
        logger,
        launcher: ProcessManager::default(),
        downloads: DownloadManager::default(),
        oauth: OAuthStateStore::default(),
        companion_enabled: std::sync::atomic::AtomicBool::new(companion_init),
    };

    tauri::Builder::default()
        .manage(state)
        .plugin(
            tauri_plugin_log::Builder::default()
                .level(log::LevelFilter::Info)
                .build(),
        )
        .setup(|app| {
            use tauri::menu::{Menu, MenuItem};
            use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

            let show_item = MenuItem::with_id(app, "tray_show", "Abrir AZMEUS", true, None::<&str>)?;
            let hide_item = MenuItem::with_id(app, "tray_hide", "Ocultar (AZMEUS Companion)", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "tray_quit", "Sair Completamente", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &hide_item, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::with_id("azmeus_tray")
                .menu(&menu)
                .tooltip("AZMEUS Gaming Vault & Launcher")
                .on_menu_event(|app_handle, event| match event.id.as_ref() {
                    "tray_show" => restore_from_companion(app_handle),
                    "tray_hide" => hibernate_to_companion(app_handle),
                    "tray_quit" => app_handle.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        restore_from_companion(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            let _ = tray_builder.build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                let state = window.state::<CoreState>();
                if state.companion_enabled.load(Ordering::Relaxed) {
                    api.prevent_close();
                    hibernate_to_companion(window.app_handle());
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            // Window & Tray
            app_minimize,
            app_start_dragging,
            app_toggle_maximize,
            app_is_maximized,
            app_set_fullscreen,
            app_close,
            app_hide_to_tray,
            app_show_from_tray,
            set_companion_mode,
            // System, Config & Diagnostics
            commands::get_config,
            commands::update_config,
            commands::test_steamgrid_key,
            commands::get_disk_space,
            commands::get_system_diagnostics,
            commands::get_recent_logs,
            commands::pick_file,
            commands::pick_directory,
            commands::save_file_dialog,
            commands::export_json_to_path,
            commands::app_open_url,
            commands::open_folder,
            commands::set_discord_presence,
            commands::get_windows_startup,
            commands::set_windows_startup,
            // Library, Integrations & Launching
            commands::get_library,
            commands::save_installation,
            commands::delete_installation,
            commands::scan_installed_games,
            commands::list_categories,
            commands::save_category,
            commands::launch_game,
            commands::kill_game,
            commands::get_running_games,
            // Catalog & Sources
            commands::list_sources,
            commands::add_remote_source,
            commands::import_local_source,
            commands::toggle_source,
            commands::sync_source,
            commands::refresh_all_sources,
            commands::delete_source,
            commands::delete_all_sources,
            commands::detect_downloaded_source,
            commands::query_catalog,
            // Downloads & Post-Download
            commands::start_download,
            commands::pause_download,
            commands::resume_download,
            commands::cancel_download,
            commands::get_active_downloads,
            commands::inspect_post_download,
            commands::extract_archive,
            commands::mount_iso,
            commands::run_installer,
            // Saves & Cloud Sync
            commands::detect_save_paths,
            commands::backup_save_snapshot,
            commands::list_save_snapshots,
            commands::pin_save_snapshot,
            commands::restore_save_snapshot,
            commands::get_cloud_accounts,
            commands::start_gdrive_oauth,
            commands::poll_gdrive_oauth,
            commands::sync_cloud_save,
            // Achievements & Profiles
            commands::get_game_achievements,
            commands::get_achievements_summary,
            commands::get_profiles,
            commands::get_active_account,
            commands::register_account,
            // Metadata, PKG & Recomp
            commands::get_art_cache,
            commands::fetch_game_cover,
            commands::fetch_game_art,
            commands::select_game_art,
            commands::fetch_game_screenshots,
            commands::fetch_hltb,
            commands::inspect_pkg,
            commands::detect_recomp_rom,
            // Extended Parity Commands
            commands::get_companion_status,
            commands::detect_emulators,
            commands::create_profile,
            commands::set_active_profile,
            commands::update_profile,
            commands::delete_profile,
            commands::login_account,
            commands::switch_account,
            commands::logout_account,
            commands::list_accounts,
            commands::delete_account,
            commands::sync_google_profile,
            commands::delete_google_account_data,
            commands::get_launcher_achievements,
            commands::unlock_launcher_achievement,
            commands::scan_game_achievements,
            commands::check_recent_achievements,
            commands::unlock_game_achievement,
            commands::search_steamgrid_assets,
            commands::fetch_game_icon,
            commands::save_cloud_oauth_config,
            commands::save_cloud_settings,
            commands::add_local_cloud_account,
            commands::delete_cloud_account,
            commands::set_game_cloud_account,
            commands::list_cloud_save_files,
            commands::get_cloud_status,
            commands::flush_cloud_queue,
            commands::unpack_pkg,
            commands::get_pkg_status,
            commands::setup_recomp,
            commands::get_recomp_status,
            commands::start_torrent,
            commands::list_torrents,
            commands::pause_torrent,
            commands::resume_torrent,
            commands::stop_seeding,
            commands::cancel_torrent,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
