#[cfg(test)]
mod tests {
    use crate::achievements;
    use crate::catalog;
    use crate::config::AppConfig;
    use crate::db::Database;
    use crate::downloads;
    use crate::library::{self, CustomCategory, LibraryInstallation};
    use crate::logging::AppLogger;
    use crate::metadata;
    use crate::paths::{AppPaths, validate_safe_user_path};
    use crate::profiles;
    use crate::recomp;
    use crate::saves;
    use crate::system;
    use std::fs;
    use std::io::Write;
    use std::path::PathBuf;
    use uuid::Uuid;

    fn make_temp_paths(name: &str) -> AppPaths {
        let root = std::env::temp_dir().join(format!("azmeus_test_{}_{}", name, Uuid::new_v4()));
        let logs_dir = root.join("logs");
        let saves_backup_dir = root.join("backups");
        let downloads_dir = root.join("downloads");
        let sources_dir = root.join("sources_data");
        let achievements_cache_dir = root.join("achievements_cache");
        for d in [
            &root,
            &logs_dir,
            &saves_backup_dir,
            &downloads_dir,
            &sources_dir,
            &achievements_cache_dir,
        ] {
            fs::create_dir_all(d).unwrap();
        }
        AppPaths {
            app_data_dir: root.clone(),
            db_path: root.join("azmeus.db"),
            config_path: root.join("config.json"),
            cloud_accounts_path: root.join("cloud_accounts.json"),
            oauth_config_path: root.join("oauth_config.json"),
            pkg_keys_path: root.join("pkg_keys.json"),
            downloads_dir,
            saves_backup_dir,
            sources_dir,
            achievements_cache_dir,
            logs_dir,
            legacy_root: None,
        }
    }

    fn cleanup_paths(paths: &AppPaths) {
        let _ = fs::remove_dir_all(&paths.app_data_dir);
    }

    #[test]
    fn test_security_path_validation() {
        assert!(validate_safe_user_path("C:\\Games\\HollowKnight\\hollow.exe").is_ok());
        assert!(validate_safe_user_path("\\\\192.168.1.10\\share\\evil.exe").is_err());
        assert!(validate_safe_user_path("C:\\Windows\\System32\\cmd.exe").is_err());
        assert!(validate_safe_user_path("   ").is_err());
    }

    #[test]
    fn test_config_persistence_and_masking() {
        let paths = make_temp_paths("config");
        let mut cfg = AppConfig::load(&paths);
        assert_eq!(cfg.theme, "azmeus-v2");

        cfg.theme = "crimson".into();
        cfg.language = "en-US".into();
        cfg.steamgrid_api_key = "sgdb_secret_12345678".into();
        cfg.companion_enabled = false;
        cfg.save(&paths).unwrap();

        let pub_view = cfg.to_public();
        assert!(pub_view.has_steamgrid_key);
        assert!(!pub_view.masked_key.contains("secret_1234"));
        assert!(pub_view.masked_key.ends_with("5678"));

        // Reload from disk to verify persistence across restarts
        let reloaded = AppConfig::load(&paths);
        assert_eq!(reloaded.theme, "crimson");
        assert_eq!(reloaded.language, "en-US");
        assert_eq!(reloaded.steamgrid_api_key, "sgdb_secret_12345678");
        assert!(!reloaded.companion_enabled);
        cleanup_paths(&paths);
    }

    #[test]
    fn test_sqlite_library_and_categories_crud() {
        let paths = make_temp_paths("library");
        let logger = AppLogger::new(&paths.logs_dir);
        let db = Database::open(&paths, &logger).unwrap();

        let item = LibraryInstallation {
            id: "game_test_1".into(),
            game_id: Some("1091500".into()),
            title: "Cyberpunk Test".into(),
            platform: "pc".into(),
            executable_path: "C:\\Games\\CP\\cp.exe".into(),
            working_dir: "C:\\Games\\CP".into(),
            launch_arguments: Some("--skip-intro".into()),
            target_file_path: None,
            cover_url: Some("https://example.com/cover.jpg".into()),
            banner_url: None,
            logo_url: None,
            icon_url: None,
            added_at: None,
            last_played_at: None,
            total_play_time_seconds: 120,
            status: "ready".into(),
            user_tags: Some(vec!["RPG".into()]),
            uris: None,
            file_size: Some("70 GB".into()),
            is_recomp: false,
            steam_appid: Some("1091500".into()),
        };

        let saved = library::save_installation(&db, item).unwrap();
        assert_eq!(saved.title, "Cyberpunk Test");

        let all = library::get_all_library(&db).unwrap();
        assert_eq!(all.len(), 1);
        assert_eq!(all[0].total_play_time_seconds, 120);

        let cat = CustomCategory {
            id: "cat_rpg".into(),
            name: "RPG".into(),
            color: Some("#a855f7".into()),
            icon: None,
            sort_order: 0,
        };
        library::save_category(&db, cat).unwrap();
        let cats = library::list_categories(&db).unwrap();
        assert_eq!(cats.len(), 1);
        assert_eq!(cats[0].name, "RPG");

        library::delete_installation(&db, "game_test_1").unwrap();
        assert!(library::get_all_library(&db).unwrap().is_empty());
        cleanup_paths(&paths);
    }

    #[test]
    fn test_catalog_import_query_toggle_delete() {
        let paths = make_temp_paths("catalog");
        let logger = AppLogger::new(&paths.logs_dir);
        let db = Database::open(&paths, &logger).unwrap();

        let sample_json = serde_json::json!({
            "name": "Test Source",
            "downloads": [
                {
                    "title": "Hollow Knight",
                    "uris": ["https://example.com/hk.zip"],
                    "fileSize": "1.2 GB",
                    "uploadDate": "2026-01-01"
                },
                {
                    "title": "Celeste",
                    "uris": ["https://example.com/celeste.zip"],
                    "fileSize": "500 MB",
                    "uploadDate": "2026-01-02"
                }
            ]
        })
        .to_string();

        let res = catalog::import_local_source_json(&db, &paths, "Test Source", &sample_json, None).unwrap();
        assert!(res.success);
        assert_eq!(res.source.as_ref().unwrap().item_count, 2);

        let sources = catalog::list_sources(&db).unwrap();
        assert_eq!(sources.len(), 1);
        let sid = sources[0].id.clone();

        let queried = catalog::query_catalog(&db, Some("Hollow"), None, None, 10, 0).unwrap();
        assert_eq!(queried.len(), 1);
        assert_eq!(queried[0].title, "Hollow Knight");

        let enabled_after = catalog::toggle_source(&db, &paths, &sid).unwrap();
        assert!(!enabled_after);

        let after_disable = catalog::query_catalog(&db, None, None, None, 10, 0).unwrap();
        assert!(after_disable.is_empty());

        catalog::delete_source(&db, &paths, &sid).unwrap();
        assert!(catalog::list_sources(&db).unwrap().is_empty());
        cleanup_paths(&paths);
    }

    #[test]
    fn test_saves_backup_pin_and_restore_roundtrip() {
        let paths = make_temp_paths("saves");
        let logger = AppLogger::new(&paths.logs_dir);
        let db = Database::open(&paths, &logger).unwrap();

        let save_dir = paths.app_data_dir.join("game_save_dir");
        fs::create_dir_all(&save_dir).unwrap();
        let save_file = save_dir.join("slot1.sav");
        fs::write(&save_file, b"SAVE_V1_DATA").unwrap();

        let snaps = saves::create_backup_snapshot(
            &db,
            &paths,
            "game_save_1",
            "Test Game",
            &save_dir.to_string_lossy(),
            3,
        )
        .unwrap();
        assert_eq!(snaps.len(), 1);
        let snap_name = snaps[0].file.clone();

        saves::pin_snapshot(&paths, "game_save_1", &snap_name, true).unwrap();
        let listed = saves::list_snapshots(&paths, "game_save_1", 3).unwrap();
        assert!(listed[0].pinned);

        fs::write(&save_file, b"CORRUPTED_V2").unwrap();
        let safety_backup = saves::restore_snapshot(
            &paths,
            "game_save_1",
            &snap_name,
            &save_dir.to_string_lossy(),
        )
        .unwrap();
        assert!(safety_backup.is_some());
        assert_eq!(fs::read(&save_file).unwrap(), b"SAVE_V1_DATA");

        let listed_after = saves::list_snapshots(&paths, "game_save_1", 5).unwrap();
        assert!(listed_after.iter().any(|s| s.file.starts_with("pre_restore_")));
        cleanup_paths(&paths);
    }

    #[test]
    fn test_profiles_and_accounts_lifecycle() {
        let paths = make_temp_paths("profiles");
        let logger = AppLogger::new(&paths.logs_dir);
        let db = Database::open(&paths, &logger).unwrap();

        let (acc, prof) =
            profiles::register_local_account(&db, "Tester", "tester@azmeus.local", "pass1234").unwrap();
        assert_eq!(acc.username, "Tester");
        assert_eq!(prof.name, "Tester");

        profiles::logout_account(&db).unwrap();
        let (acc_logged, _) =
            profiles::login_local_account(&db, "tester@azmeus.local", "pass1234").unwrap();
        assert_eq!(acc_logged.email, "tester@azmeus.local");

        assert!(profiles::login_local_account(&db, "tester@azmeus.local", "wrongpass").is_err());

        let p2 = profiles::create_profile(&db, "SecondPlayer", None).unwrap();
        let updated = profiles::update_profile(
            &db,
            &p2.id,
            Some("RenamedPlayer"),
            None,
            Some(5),
            Some(420),
        )
        .unwrap();
        assert_eq!(updated.name, "RenamedPlayer");
        assert_eq!(updated.level, 5);
        assert_eq!(updated.xp, 420);

        profiles::set_active_profile(&db, &prof.id).unwrap();
        profiles::delete_profile(&db, &p2.id).unwrap();
        cleanup_paths(&paths);
    }

    #[test]
    fn test_achievements_ini_parser_and_summary() {
        let paths = make_temp_paths("ach");
        let logger = AppLogger::new(&paths.logs_dir);
        let db = Database::open(&paths, &logger).unwrap();

        let game_dir = paths.app_data_dir.join("game_ach");
        let gse_dir = game_dir.join("steam_settings");
        fs::create_dir_all(&gse_dir).unwrap();
        fs::write(
            gse_dir.join("achievements.ini"),
            "[ACH_FIRST_BLOOD]\nAchieved=1\nUnlockTime=1700000000\n",
        )
        .unwrap();

        let unlocked = achievements::scan_unlocked_for_app("999999", Some(&game_dir));
        assert!(unlocked.contains_key("ach_first_blood"));
        assert_eq!(unlocked.get("ach_first_blood").unwrap().unlock_time, Some(1700000000));

        let summary = achievements::get_achievements_summary(&db).unwrap();
        assert!(summary.is_object());
        cleanup_paths(&paths);
    }

    #[test]
    fn test_art_cache_and_archive_extraction() {
        let paths = make_temp_paths("art_zip");
        let logger = AppLogger::new(&paths.logs_dir);
        let db = Database::open(&paths, &logger).unwrap();

        metadata::set_art_cache(&db, "cover", "hollow knight", "https://example.com/hk.png").unwrap();
        let map = metadata::get_art_cache_map(&db, "cover").unwrap();
        assert_eq!(
            map.get("hollow knight").map(String::as_str),
            Some("https://example.com/hk.png")
        );

        let zip_path = paths.downloads_dir.join("bundle.zip");
        {
            let file = fs::File::create(&zip_path).unwrap();
            let mut zw = zip::ZipWriter::new(file);
            let opts = zip::write::SimpleFileOptions::default();
            zw.start_file("hello.txt", opts).unwrap();
            zw.write_all(b"AZMEUS_OK").unwrap();
            zw.finish().unwrap();
        }
        let inspect = downloads::inspect_path(&zip_path.to_string_lossy()).unwrap();
        assert_eq!(inspect.archives.len(), 1);

        let extract_dir = paths.downloads_dir.join("out");
        let extracted = downloads::extract_archive_to(
            &zip_path.to_string_lossy(),
            &extract_dir.to_string_lossy(),
        )
        .unwrap();
        assert!(PathBuf::from(&extracted).exists());
        assert_eq!(fs::read_to_string(extract_dir.join("hello.txt")).unwrap(), "AZMEUS_OK");
        cleanup_paths(&paths);
    }

    #[test]
    fn test_system_diagnostics_disk_and_recomp() {
        let paths = make_temp_paths("sys");
        let cfg = AppConfig::load(&paths);
        let logger = AppLogger::new(&paths.logs_dir);
        let diag = system::get_system_diagnostics(&paths);
        assert!(!diag.os_name.is_empty());
        assert!(diag.cpu_cores >= 1);

        let disk = system::get_disk_space(&cfg, &paths);
        assert!(!disk.drive.is_empty());

        let rom_dir = paths.app_data_dir.join("roms");
        fs::create_dir_all(&rom_dir).unwrap();
        fs::write(rom_dir.join("Super Mario 64 (USA).z64"), b"ROM").unwrap();
        let det = recomp::detect_local_rom("Super Mario 64", Some(&rom_dir.to_string_lossy())).unwrap();
        assert!(det.found);
        assert!(PathBuf::from(det.path.unwrap()).exists());
        assert!(logger.recent(10).is_empty());
        cleanup_paths(&paths);
    }

    #[test]
    fn test_platform_integrations_scan() {
        let detected = crate::integrations::scan_all_platforms(None);
        // Should return a valid list without panicking regardless of installed stores
        for g in &detected {
            assert!(!g.title.trim().is_empty());
            assert!(!g.platform.trim().is_empty());
        }
    }
}
