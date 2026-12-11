use crate::db::Database;
use crate::error::{AppError, AppResult};
use crate::integrations::{DetectedGame, scan_all_platforms};
use chrono::Utc;
use rusqlite::{OptionalExtension, params};
use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LibraryInstallation {
    pub id: String,
    pub game_id: Option<String>,
    pub title: String,
    #[serde(default = "default_platform")]
    pub platform: String,
    #[serde(default)]
    pub executable_path: String,
    #[serde(default)]
    pub working_dir: String,
    #[serde(default)]
    pub launch_arguments: Option<String>,
    #[serde(default)]
    pub target_file_path: Option<String>,
    #[serde(default)]
    pub cover_url: Option<String>,
    #[serde(default)]
    pub banner_url: Option<String>,
    #[serde(default)]
    pub logo_url: Option<String>,
    #[serde(default)]
    pub icon_url: Option<String>,
    #[serde(default)]
    pub added_at: Option<String>,
    #[serde(default)]
    pub last_played_at: Option<String>,
    #[serde(default)]
    pub total_play_time_seconds: i64,
    #[serde(default = "default_status")]
    pub status: String,
    #[serde(default)]
    pub user_tags: Option<Vec<String>>,
    #[serde(default)]
    pub uris: Option<Vec<String>>,
    #[serde(default)]
    pub file_size: Option<String>,
    #[serde(default)]
    pub is_recomp: bool,
    #[serde(default)]
    pub steam_appid: Option<String>,
}

fn default_platform() -> String {
    "pc".to_string()
}
fn default_status() -> String {
    "ready".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomCategory {
    pub id: String,
    pub name: String,
    pub color: Option<String>,
    pub icon: Option<String>,
    pub sort_order: i64,
}

pub fn get_all_library(db: &Database) -> AppResult<Vec<LibraryInstallation>> {
    db.with_conn(|c| {
        let mut stmt = c.prepare(
            "SELECT id, game_id, title, platform, executable_path, working_dir, launch_arguments,
                    target_file_path, cover_url, banner_url, logo_url, icon_url, added_at, last_played_at,
                    total_play_time_seconds, status, user_tags_json, uris_json, file_size, is_recomp, steam_appid
             FROM library_installations
             ORDER BY COALESCE(last_played_at, added_at) DESC",
        )?;
        let rows = stmt.query_map([], |row| {
            let exe: String = row.get::<_, Option<String>>(4)?.unwrap_or_default();
            let mut status: String = row.get::<_, Option<String>>(15)?.unwrap_or_else(|| "ready".into());
            if !exe.trim().is_empty() && status != "not_installed" && status != "cloud_only" {
                status = if Path::new(&exe).exists() {
                    "ready".to_string()
                } else {
                    "missing_executable".to_string()
                };
            }
            let tags_raw: Option<String> = row.get(16)?;
            let uris_raw: Option<String> = row.get(17)?;
            Ok(LibraryInstallation {
                id: row.get(0)?,
                game_id: row.get(1)?,
                title: row.get(2)?,
                platform: row.get::<_, Option<String>>(3)?.unwrap_or_else(|| "pc".into()),
                executable_path: exe,
                working_dir: row.get::<_, Option<String>>(5)?.unwrap_or_default(),
                launch_arguments: row.get(6)?,
                target_file_path: row.get(7)?,
                cover_url: row.get(8)?,
                banner_url: row.get(9)?,
                logo_url: row.get(10)?,
                icon_url: row.get(11)?,
                added_at: row.get(12)?,
                last_played_at: row.get(13)?,
                total_play_time_seconds: row.get(14)?,
                status,
                user_tags: tags_raw.and_then(|s| serde_json::from_str(&s).ok()),
                uris: uris_raw.and_then(|s| serde_json::from_str(&s).ok()),
                file_size: row.get(18)?,
                is_recomp: row.get::<_, i64>(19)? != 0,
                steam_appid: row.get(20)?,
            })
        })?;

        let mut list = Vec::new();
        for r in rows {
            list.push(r?);
        }
        Ok(list)
    })
}

pub fn get_installation_by_id(db: &Database, id: &str) -> AppResult<Option<LibraryInstallation>> {
    db.with_conn(|c| {
        let mut stmt = c.prepare(
            "SELECT id, game_id, title, platform, executable_path, working_dir, launch_arguments,
                    target_file_path, cover_url, banner_url, logo_url, icon_url, added_at, last_played_at,
                    total_play_time_seconds, status, user_tags_json, uris_json, file_size, is_recomp, steam_appid
             FROM library_installations WHERE id = ?1 OR game_id = ?1 LIMIT 1",
        )?;
        let res = stmt
            .query_row(params![id], |row| {
                let tags_raw: Option<String> = row.get(16)?;
                let uris_raw: Option<String> = row.get(17)?;
                Ok(LibraryInstallation {
                    id: row.get(0)?,
                    game_id: row.get(1)?,
                    title: row.get(2)?,
                    platform: row.get::<_, Option<String>>(3)?.unwrap_or_else(|| "pc".into()),
                    executable_path: row.get::<_, Option<String>>(4)?.unwrap_or_default(),
                    working_dir: row.get::<_, Option<String>>(5)?.unwrap_or_default(),
                    launch_arguments: row.get(6)?,
                    target_file_path: row.get(7)?,
                    cover_url: row.get(8)?,
                    banner_url: row.get(9)?,
                    logo_url: row.get(10)?,
                    icon_url: row.get(11)?,
                    added_at: row.get(12)?,
                    last_played_at: row.get(13)?,
                    total_play_time_seconds: row.get(14)?,
                    status: row.get::<_, Option<String>>(15)?.unwrap_or_else(|| "ready".into()),
                    user_tags: tags_raw.and_then(|s| serde_json::from_str(&s).ok()),
                    uris: uris_raw.and_then(|s| serde_json::from_str(&s).ok()),
                    file_size: row.get(18)?,
                    is_recomp: row.get::<_, i64>(19)? != 0,
                    steam_appid: row.get(20)?,
                })
            })
            .optional()?;
        Ok(res)
    })
}

pub fn save_installation(db: &Database, mut item: LibraryInstallation) -> AppResult<LibraryInstallation> {
    if item.title.trim().is_empty() {
        return Err(AppError::Validation("Installation title is required".into()));
    }
    if item.id.trim().is_empty() {
        item.id = format!("inst_{}", chrono::Utc::now().timestamp_millis());
    }
    if item.added_at.is_none() {
        item.added_at = Some(Utc::now().to_rfc3339());
    }
    if item.working_dir.trim().is_empty() && !item.executable_path.trim().is_empty() {
        if let Some(parent) = Path::new(&item.executable_path).parent() {
            item.working_dir = parent.to_string_lossy().to_string();
        }
    }
    if !item.executable_path.trim().is_empty() && item.status != "not_installed" && item.status != "cloud_only" {
        item.status = if Path::new(&item.executable_path).exists() {
            "ready".to_string()
        } else {
            "missing_executable".to_string()
        };
    }

    let tags_json = item.user_tags.as_ref().and_then(|t| serde_json::to_string(t).ok());
    let uris_json = item.uris.as_ref().and_then(|u| serde_json::to_string(u).ok());

    db.with_conn(|c| {
        c.execute(
            "INSERT INTO library_installations (
                id, game_id, title, platform, executable_path, working_dir, launch_arguments,
                target_file_path, cover_url, banner_url, logo_url, icon_url, added_at, last_played_at,
                total_play_time_seconds, status, user_tags_json, uris_json, file_size, is_recomp, steam_appid
            ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21)
            ON CONFLICT(id) DO UPDATE SET
                game_id = excluded.game_id,
                title = excluded.title,
                platform = excluded.platform,
                executable_path = excluded.executable_path,
                working_dir = excluded.working_dir,
                launch_arguments = excluded.launch_arguments,
                target_file_path = excluded.target_file_path,
                cover_url = COALESCE(excluded.cover_url, library_installations.cover_url),
                banner_url = COALESCE(excluded.banner_url, library_installations.banner_url),
                logo_url = COALESCE(excluded.logo_url, library_installations.logo_url),
                icon_url = COALESCE(excluded.icon_url, library_installations.icon_url),
                last_played_at = COALESCE(excluded.last_played_at, library_installations.last_played_at),
                total_play_time_seconds = MAX(excluded.total_play_time_seconds, library_installations.total_play_time_seconds),
                status = excluded.status,
                user_tags_json = COALESCE(excluded.user_tags_json, library_installations.user_tags_json),
                uris_json = COALESCE(excluded.uris_json, library_installations.uris_json),
                file_size = COALESCE(excluded.file_size, library_installations.file_size),
                is_recomp = excluded.is_recomp,
                steam_appid = COALESCE(excluded.steam_appid, library_installations.steam_appid)",
            params![
                item.id,
                item.game_id,
                item.title,
                item.platform,
                item.executable_path,
                item.working_dir,
                item.launch_arguments,
                item.target_file_path,
                item.cover_url,
                item.banner_url,
                item.logo_url,
                item.icon_url,
                item.added_at,
                item.last_played_at,
                item.total_play_time_seconds,
                item.status,
                tags_json,
                uris_json,
                item.file_size,
                if item.is_recomp { 1 } else { 0 },
                item.steam_appid,
            ],
        )?;
        Ok(())
    })?;

    Ok(item)
}

pub fn delete_installation(db: &Database, id: &str) -> AppResult<bool> {
    db.with_conn(|c| {
        let affected = c.execute(
            "DELETE FROM library_installations WHERE id = ?1 OR game_id = ?1",
            params![id],
        )?;
        Ok(affected > 0)
    })
}

pub fn scan_installed_games(db: &Database, custom_folder: Option<&str>) -> AppResult<Vec<DetectedGame>> {
    let mut detected = scan_all_platforms(custom_folder);
    // Attach cached covers from SQLite art_cache
    let _ = db.with_conn(|c| {
        for g in &mut detected {
            let clean = g.title.to_lowercase().trim().to_string();
            if let Ok(Some(url)) = c
                .query_row(
                    "SELECT url FROM art_cache WHERE kind = 'cover' AND cache_key = ?1 LIMIT 1",
                    params![clean],
                    |row| row.get::<_, String>(0),
                )
                .optional()
            {
                g.cover_url = Some(url);
            }
        }
        Ok(())
    });
    Ok(detected)
}

pub fn list_categories(db: &Database) -> AppResult<Vec<CustomCategory>> {
    db.with_conn(|c| {
        let mut stmt = c.prepare(
            "SELECT id, name, color, icon, sort_order FROM custom_categories ORDER BY sort_order ASC, name ASC",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok(CustomCategory {
                id: r.get(0)?,
                name: r.get(1)?,
                color: r.get(2)?,
                icon: r.get(3)?,
                sort_order: r.get(4)?,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    })
}

pub fn save_category(db: &Database, cat: CustomCategory) -> AppResult<CustomCategory> {
    if cat.name.trim().is_empty() {
        return Err(AppError::Validation("Category name cannot be empty".into()));
    }
    db.with_conn(|c| {
        c.execute(
            "INSERT INTO custom_categories (id, name, color, icon, sort_order) VALUES (?1,?2,?3,?4,?5)
             ON CONFLICT(id) DO UPDATE SET name = excluded.name, color = excluded.color, icon = excluded.icon, sort_order = excluded.sort_order",
            params![cat.id, cat.name, cat.color, cat.icon, cat.sort_order],
        )?;
        Ok(())
    })?;
    Ok(cat)
}
