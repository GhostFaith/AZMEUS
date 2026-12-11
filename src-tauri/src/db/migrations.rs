use crate::error::AppResult;
use crate::logging::AppLogger;
use crate::paths::AppPaths;
use rusqlite::{Connection, params};
use serde_json::Value;
use std::path::Path;

pub fn run_schema_migrations(conn: &mut Connection) -> AppResult<()> {
    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS app_metadata (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sources (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            url TEXT NOT NULL,
            file_name TEXT,
            enabled INTEGER NOT NULL DEFAULT 1,
            is_official INTEGER NOT NULL DEFAULT 0,
            item_count INTEGER NOT NULL DEFAULT 0,
            last_sync TEXT,
            created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS catalog_games (
            id TEXT PRIMARY KEY,
            source_id TEXT NOT NULL,
            source_name TEXT NOT NULL,
            title TEXT NOT NULL,
            clean_title TEXT NOT NULL,
            canonical_key TEXT NOT NULL,
            platform TEXT NOT NULL DEFAULT 'pc',
            year INTEGER,
            rating REAL,
            genre TEXT,
            file_size TEXT,
            timestamp INTEGER DEFAULT 0,
            popularity REAL DEFAULT 0,
            uris_json TEXT NOT NULL DEFAULT '[]',
            tags_json TEXT NOT NULL DEFAULT '[]',
            description_html TEXT,
            is_recomp INTEGER NOT NULL DEFAULT 0,
            has_recomp INTEGER NOT NULL DEFAULT 0,
            cover_url TEXT,
            banner_url TEXT,
            logo_url TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_catalog_canonical ON catalog_games(canonical_key);
        CREATE INDEX IF NOT EXISTS idx_catalog_source ON catalog_games(source_id);
        CREATE INDEX IF NOT EXISTS idx_catalog_platform ON catalog_games(platform);
        CREATE INDEX IF NOT EXISTS idx_catalog_popularity ON catalog_games(popularity DESC);

        CREATE TABLE IF NOT EXISTS library_installations (
            id TEXT PRIMARY KEY,
            game_id TEXT,
            title TEXT NOT NULL,
            platform TEXT NOT NULL DEFAULT 'pc',
            executable_path TEXT,
            working_dir TEXT,
            launch_arguments TEXT,
            target_file_path TEXT,
            cover_url TEXT,
            banner_url TEXT,
            logo_url TEXT,
            icon_url TEXT,
            added_at TEXT,
            last_played_at TEXT,
            total_play_time_seconds INTEGER NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'ready',
            user_tags_json TEXT,
            uris_json TEXT,
            file_size TEXT,
            is_recomp INTEGER NOT NULL DEFAULT 0,
            steam_appid TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_library_title ON library_installations(title);
        CREATE INDEX IF NOT EXISTS idx_library_game_id ON library_installations(game_id);

        CREATE TABLE IF NOT EXISTS custom_categories (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL UNIQUE,
            color TEXT,
            icon TEXT,
            sort_order INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS game_categories (
            game_id TEXT NOT NULL,
            category_id TEXT NOT NULL,
            PRIMARY KEY (game_id, category_id)
        );

        CREATE TABLE IF NOT EXISTS favorites (
            game_id TEXT PRIMARY KEY,
            added_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS profiles (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            avatar TEXT,
            avatar_url TEXT,
            created_at TEXT,
            level INTEGER NOT NULL DEFAULT 1,
            xp INTEGER NOT NULL DEFAULT 0,
            total_playtime_seconds INTEGER NOT NULL DEFAULT 0,
            games_played_count INTEGER NOT NULL DEFAULT 0,
            favorites_json TEXT NOT NULL DEFAULT '[]',
            achievements_json TEXT NOT NULL DEFAULT '[]',
            game_achievements_json TEXT NOT NULL DEFAULT '{}'
        );

        CREATE TABLE IF NOT EXISTS accounts (
            id TEXT PRIMARY KEY,
            username TEXT NOT NULL,
            email TEXT NOT NULL,
            password_salt TEXT,
            password_hash TEXT,
            avatar TEXT,
            profile_id TEXT NOT NULL,
            provider TEXT NOT NULL DEFAULT 'local',
            cloud_account_id TEXT,
            use_for_saves INTEGER NOT NULL DEFAULT 1,
            created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS save_mappings (
            game_id TEXT PRIMARY KEY,
            save_path TEXT NOT NULL,
            title TEXT,
            updated_at TEXT
        );

        CREATE TABLE IF NOT EXISTS pending_cloud_sync (
            id TEXT PRIMARY KEY,
            payload_json TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS art_cache (
            kind TEXT NOT NULL,
            cache_key TEXT NOT NULL,
            url TEXT NOT NULL,
            updated_at INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (kind, cache_key)
        );

        CREATE TABLE IF NOT EXISTS steam_appids_cache (
            title_key TEXT PRIMARY KEY,
            app_id TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS hltb_cache (
            title_key TEXT PRIMARY KEY,
            payload_json TEXT NOT NULL,
            updated_at INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS achievements_schema_cache (
            app_id TEXT PRIMARY KEY,
            schema_json TEXT NOT NULL,
            updated_at INTEGER NOT NULL DEFAULT 0
        );
        ",
    )?;
    Ok(())
}

pub fn import_legacy_json(
    conn: &mut Connection,
    legacy_root: &Path,
    paths: &AppPaths,
    logger: &AppLogger,
) -> AppResult<()> {
    let tx = conn.transaction()?;

    // 1. library_installations.json
    let lib_file = legacy_root.join("library_installations.json");
    if lib_file.exists() {
        if let Ok(raw) = std::fs::read_to_string(&lib_file) {
            if let Ok(Value::Array(items)) = serde_json::from_str::<Value>(&raw) {
                for item in items {
                    let Some(id) = item.get("id").and_then(|v| v.as_str()) else {
                        continue;
                    };
                    let title = item.get("title").and_then(|v| v.as_str()).unwrap_or("Unknown");
                    let uris_json = item.get("uris").map(|v| v.to_string());
                    let tags_json = item.get("user_tags").map(|v| v.to_string());
                    let _ = tx.execute(
                        "INSERT OR IGNORE INTO library_installations (
                            id, game_id, title, platform, executable_path, working_dir, launch_arguments,
                            target_file_path, cover_url, banner_url, logo_url, icon_url, added_at, last_played_at,
                            total_play_time_seconds, status, user_tags_json, uris_json, file_size, is_recomp, steam_appid
                         ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21)",
                        params![
                            id,
                            item.get("game_id").and_then(|v| v.as_str()),
                            title,
                            item.get("platform").and_then(|v| v.as_str()).unwrap_or("pc"),
                            item.get("executable_path").and_then(|v| v.as_str()),
                            item.get("working_dir").and_then(|v| v.as_str()),
                            item.get("launch_arguments").and_then(|v| v.as_str()),
                            item.get("target_file_path").and_then(|v| v.as_str()),
                            item.get("cover_url").and_then(|v| v.as_str()),
                            item.get("banner_url").and_then(|v| v.as_str()),
                            item.get("logo_url").and_then(|v| v.as_str()),
                            item.get("icon_url").and_then(|v| v.as_str()),
                            item.get("added_at").and_then(|v| v.as_str()),
                            item.get("last_played_at").and_then(|v| v.as_str()),
                            item.get("total_play_time_seconds").and_then(|v| v.as_i64()).unwrap_or(0),
                            item.get("status").and_then(|v| v.as_str()).unwrap_or("ready"),
                            tags_json,
                            uris_json,
                            item.get("file_size").and_then(|v| v.as_str()),
                            if item.get("is_recomp").and_then(|v| v.as_bool()).unwrap_or(false) { 1 } else { 0 },
                            item.get("steam_appid").and_then(|v| v.as_str()),
                        ],
                    );
                }
                logger.info("db", "Imported library_installations.json");
            }
        }
    }

    // 2. sources.json
    let src_file = legacy_root.join("sources.json");
    if src_file.exists() {
        if let Ok(raw) = std::fs::read_to_string(&src_file) {
            if let Ok(Value::Array(sources)) = serde_json::from_str::<Value>(&raw) {
                for s in sources {
                    let Some(id) = s.get("id").and_then(|v| v.as_str()) else { continue; };
                    let _ = tx.execute(
                        "INSERT OR IGNORE INTO sources (id, name, url, file_name, enabled, is_official, item_count, last_sync, created_at)
                         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)",
                        params![
                            id,
                            s.get("name").and_then(|v| v.as_str()).unwrap_or("Source"),
                            s.get("url").and_then(|v| v.as_str()).unwrap_or(""),
                            s.get("fileName").and_then(|v| v.as_str()),
                            if s.get("enabled").and_then(|v| v.as_bool()).unwrap_or(true) { 1 } else { 0 },
                            if s.get("isOfficial").and_then(|v| v.as_bool()).unwrap_or(false) { 1 } else { 0 },
                            s.get("itemCount").or_else(|| s.get("gameCount")).and_then(|v| v.as_i64()).unwrap_or(0),
                            s.get("lastSync").and_then(|v| v.as_str()),
                            s.get("createdAt").and_then(|v| v.as_str()),
                        ],
                    );
                }
                logger.info("db", "Imported sources.json");
            }
        }
    }

    // 3. profiles.json
    let prof_file = legacy_root.join("profiles.json");
    if prof_file.exists() {
        if let Ok(raw) = std::fs::read_to_string(&prof_file) {
            if let Ok(parsed) = serde_json::from_str::<Value>(&raw) {
                if let Some(active_id) = parsed.get("activeProfileId").and_then(|v| v.as_str()) {
                    let _ = tx.execute(
                        "INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('active_profile_id', ?1)",
                        params![active_id],
                    );
                }
                if let Some(Value::Array(profs)) = parsed.get("profiles") {
                    for p in profs {
                        let Some(id) = p.get("id").and_then(|v| v.as_str()) else { continue; };
                        let fav_json = p.get("favorites").map(|v| v.to_string()).unwrap_or_else(|| "[]".into());
                        let ach_json = p.get("achievements").map(|v| v.to_string()).unwrap_or_else(|| "[]".into());
                        let gach_json = p.get("gameAchievements").map(|v| v.to_string()).unwrap_or_else(|| "{}".into());
                        let _ = tx.execute(
                            "INSERT OR IGNORE INTO profiles (id, name, avatar, avatar_url, created_at, level, xp, total_playtime_seconds, games_played_count, favorites_json, achievements_json, game_achievements_json)
                             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)",
                            params![
                                id,
                                p.get("name").and_then(|v| v.as_str()).unwrap_or("Player"),
                                p.get("avatar").and_then(|v| v.as_str()),
                                p.get("avatarUrl").and_then(|v| v.as_str()),
                                p.get("createdAt").and_then(|v| v.as_str()),
                                p.get("level").and_then(|v| v.as_i64()).unwrap_or(1),
                                p.get("xp").and_then(|v| v.as_i64()).unwrap_or(0),
                                p.get("totalPlaytimeSeconds").and_then(|v| v.as_i64()).unwrap_or(0),
                                p.get("gamesPlayedCount").and_then(|v| v.as_i64()).unwrap_or(0),
                                fav_json,
                                ach_json,
                                gach_json,
                            ],
                        );
                    }
                }
                logger.info("db", "Imported profiles.json");
            }
        }
    }

    // 4. accounts.json
    let acc_file = legacy_root.join("accounts.json");
    if acc_file.exists() {
        if let Ok(raw) = std::fs::read_to_string(&acc_file) {
            if let Ok(parsed) = serde_json::from_str::<Value>(&raw) {
                if let Some(active_id) = parsed.get("activeAccountId").and_then(|v| v.as_str()) {
                    let _ = tx.execute(
                        "INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('active_account_id', ?1)",
                        params![active_id],
                    );
                }
                if let Some(Value::Array(accs)) = parsed.get("accounts") {
                    for a in accs {
                        let Some(id) = a.get("id").and_then(|v| v.as_str()) else { continue; };
                        let _ = tx.execute(
                            "INSERT OR IGNORE INTO accounts (id, username, email, password_salt, password_hash, avatar, profile_id, provider, cloud_account_id, use_for_saves, created_at)
                             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)",
                            params![
                                id,
                                a.get("username").and_then(|v| v.as_str()).unwrap_or("User"),
                                a.get("email").and_then(|v| v.as_str()).unwrap_or("user@azmeus.local"),
                                a.get("passwordSalt").and_then(|v| v.as_str()),
                                a.get("passwordHash").and_then(|v| v.as_str()),
                                a.get("avatar").and_then(|v| v.as_str()),
                                a.get("profileId").and_then(|v| v.as_str()).unwrap_or("prof_default"),
                                a.get("provider").and_then(|v| v.as_str()).unwrap_or("local"),
                                a.get("cloudAccountId").and_then(|v| v.as_str()),
                                if a.get("useForSaves").and_then(|v| v.as_bool()).unwrap_or(true) { 1 } else { 0 },
                                a.get("createdAt").and_then(|v| v.as_str()),
                            ],
                        );
                    }
                }
                logger.info("db", "Imported accounts.json");
            }
        }
    }

    // 5. save_mappings.json
    let sm_file = legacy_root.join("save_mappings.json");
    if sm_file.exists() {
        if let Ok(raw) = std::fs::read_to_string(&sm_file) {
            if let Ok(Value::Object(map)) = serde_json::from_str::<Value>(&raw) {
                for (gid, val) in map {
                    let Some(sp) = val.get("savePath").and_then(|v| v.as_str()) else { continue; };
                    let _ = tx.execute(
                        "INSERT OR IGNORE INTO save_mappings (game_id, save_path, title, updated_at) VALUES (?1,?2,?3,?4)",
                        params![
                            gid,
                            sp,
                            val.get("title").and_then(|v| v.as_str()),
                            val.get("updatedAt").and_then(|v| v.as_str()),
                        ],
                    );
                }
            }
        }
    }

    // 6. Art caches (covers, heroes, logos, icons)
    for (kind, fname) in [
        ("cover", "covers_cache.json"),
        ("hero", "heroes_cache.json"),
        ("logo", "logos_cache.json"),
        ("icon", "icons_cache.json"),
    ] {
        let fp = legacy_root.join(fname);
        if fp.exists() {
            if let Ok(raw) = std::fs::read_to_string(&fp) {
                if let Ok(Value::Object(map)) = serde_json::from_str::<Value>(&raw) {
                    for (k, v) in map {
                        let url_opt = v.as_str().or_else(|| v.get("url").and_then(|u| u.as_str()));
                        if let Some(url) = url_opt {
                            if !url.is_empty() {
                                let _ = tx.execute(
                                    "INSERT OR IGNORE INTO art_cache (kind, cache_key, url, updated_at) VALUES (?1,?2,?3,0)",
                                    params![kind, k.to_lowercase().trim(), url],
                                );
                            }
                        }
                    }
                }
            }
        }
    }

    // 7. steam_appids_cache.json
    let appids_file = legacy_root.join("steam_appids_cache.json");
    if appids_file.exists() {
        if let Ok(raw) = std::fs::read_to_string(&appids_file) {
            if let Ok(Value::Object(map)) = serde_json::from_str::<Value>(&raw) {
                for (k, v) in map {
                    if let Some(id) = v.as_str() {
                        let _ = tx.execute(
                            "INSERT OR IGNORE INTO steam_appids_cache (title_key, app_id) VALUES (?1,?2)",
                            params![k.to_lowercase().trim(), id],
                        );
                    }
                }
            }
        }
    }

    // 8. hltb_cache.json
    let hltb_file = legacy_root.join("hltb_cache.json");
    if hltb_file.exists() {
        if let Ok(raw) = std::fs::read_to_string(&hltb_file) {
            if let Ok(Value::Object(map)) = serde_json::from_str::<Value>(&raw) {
                for (k, v) in map {
                    let _ = tx.execute(
                        "INSERT OR IGNORE INTO hltb_cache (title_key, payload_json, updated_at) VALUES (?1,?2,0)",
                        params![k.to_lowercase().trim(), v.to_string()],
                    );
                }
            }
        }
    }

    tx.commit()?;

    // Copy directory assets (sources_data, achievements_cache, backups/saves) if non-empty
    copy_dir_non_destructive(&legacy_root.join("sources_data"), &paths.sources_dir);
    copy_dir_non_destructive(&legacy_root.join("achievements_cache"), &paths.achievements_cache_dir);
    copy_dir_non_destructive(&legacy_root.join("backups").join("saves"), &paths.saves_backup_dir);

    Ok(())
}

fn copy_dir_non_destructive(src: &Path, dst: &Path) {
    if !src.exists() || !src.is_dir() {
        return;
    }
    let _ = std::fs::create_dir_all(dst);
    let Ok(entries) = std::fs::read_dir(src) else {
        return;
    };
    for ent in entries.flatten() {
        let p = ent.path();
        let target = dst.join(ent.file_name());
        if p.is_dir() {
            copy_dir_non_destructive(&p, &target);
        } else if p.is_file() && !target.exists() {
            let _ = std::fs::copy(&p, &target);
        }
    }
}
