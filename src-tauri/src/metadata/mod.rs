use crate::achievements::resolve_steam_app_id;
use crate::config::AppConfig;
use crate::db::Database;
use crate::error::AppResult;
use chrono::Utc;
use rusqlite::{OptionalExtension, params};
use serde::Serialize;
use serde_json::Value;
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScreenshotItem {
    pub id: i64,
    pub thumb: String,
    pub full: String,
}

pub fn get_art_cache_map(db: &Database, kind: &str) -> AppResult<HashMap<String, String>> {
    db.with_conn(|c| {
        let mut stmt = c.prepare("SELECT cache_key, url FROM art_cache WHERE kind = ?1")?;
        let rows = stmt.query_map(params![kind], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))?;
        let mut map = HashMap::new();
        for r in rows {
            let (k, v) = r?;
            map.insert(k, v);
        }
        Ok(map)
    })
}

pub fn set_art_cache(db: &Database, kind: &str, title_key: &str, url: &str) -> AppResult<()> {
    let key = title_key.to_lowercase().trim().to_string();
    if key.is_empty() || url.trim().is_empty() {
        return Ok(());
    }
    db.with_conn(|c| {
        c.execute(
            "INSERT INTO art_cache (kind, cache_key, url, updated_at) VALUES (?1,?2,?3,?4)
             ON CONFLICT(kind, cache_key) DO UPDATE SET url = excluded.url, updated_at = excluded.updated_at",
            params![kind, key, url.trim(), Utc::now().timestamp()],
        )?;
        Ok(())
    })
}

pub async fn fetch_game_art(
    db: &Database,
    cfg: &AppConfig,
    kind: &str,
    title: &str,
) -> Option<String> {
    let clean = title.to_lowercase().trim().to_string();
    if clean.is_empty() {
        return None;
    }

    if let Ok(Some(cached)) = db.with_conn(|c| {
        c.query_row(
            "SELECT url FROM art_cache WHERE kind = ?1 AND cache_key = ?2 LIMIT 1",
            params![kind, clean],
            |r| r.get::<_, String>(0),
        )
        .optional()
        .map_err(Into::into)
    }) {
        return Some(cached);
    }

    let api_key = cfg.steamgrid_api_key.trim();
    if !api_key.is_empty() {
        if let Some(sgdb_id) = search_steamgriddb_id(title, api_key).await {
            let endpoint = match kind {
                "hero" => format!("https://www.steamgriddb.com/api/v2/heroes/game/{}", sgdb_id),
                "logo" => format!("https://www.steamgriddb.com/api/v2/logos/game/{}", sgdb_id),
                "icon" => format!("https://www.steamgriddb.com/api/v2/icons/game/{}", sgdb_id),
                _ => format!("https://www.steamgriddb.com/api/v2/grids/game/{}", sgdb_id),
            };
            if let Ok(client) = reqwest::Client::builder().timeout(std::time::Duration::from_secs(6)).build() {
                if let Ok(resp) = client.get(&endpoint).bearer_auth(api_key).send().await {
                    if let Ok(json) = resp.json::<Value>().await {
                        if let Some(url) = json
                            .get("data")
                            .and_then(|d| d.as_array())
                            .and_then(|arr| arr.first())
                            .and_then(|x| x.get("url"))
                            .and_then(|u| u.as_str())
                        {
                            let _ = set_art_cache(db, kind, &clean, url);
                            return Some(url.to_string());
                        }
                    }
                }
            }
        }
    }

    // Fallback to Steam Store header / library_600x900
    if kind == "cover" || kind == "hero" {
        if let Some(app_id) = resolve_steam_app_id(db, title, None, None, None).await {
            let url = if kind == "cover" {
                format!("https://shared.steamstatic.com/store_item_assets/steam/apps/{}/library_600x900.jpg", app_id)
            } else {
                format!("https://shared.steamstatic.com/store_item_assets/steam/apps/{}/library_hero.jpg", app_id)
            };
            let _ = set_art_cache(db, kind, &clean, &url);
            return Some(url);
        }
    }
    None
}

async fn search_steamgriddb_id(title: &str, api_key: &str) -> Option<i64> {
    let client = reqwest::Client::builder().timeout(std::time::Duration::from_secs(6)).build().ok()?;
    let url = format!(
        "https://www.steamgriddb.com/api/v2/search/autocomplete/{}",
        urlencoding::encode(title.trim())
    );
    let resp = client.get(&url).bearer_auth(api_key).send().await.ok()?;
    let json: Value = resp.json().await.ok()?;
    json.get("data")?.as_array()?.first()?.get("id")?.as_i64()
}

pub async fn fetch_steam_screenshots(db: &Database, title: &str) -> Vec<ScreenshotItem> {
    let Some(app_id) = resolve_steam_app_id(db, title, None, None, None).await else {
        return Vec::new();
    };
    let Ok(client) = reqwest::Client::builder().timeout(std::time::Duration::from_secs(7)).build() else {
        return Vec::new();
    };
    let url = format!(
        "https://store.steampowered.com/api/appdetails?appids={}&filters=screenshots",
        app_id
    );
    let Ok(resp) = client.get(&url).send().await else { return Vec::new(); };
    let Ok(json) = resp.json::<Value>().await else { return Vec::new(); };
    let Some(list) = json
        .get(&app_id)
        .and_then(|x| x.get("data"))
        .and_then(|x| x.get("screenshots"))
        .and_then(|x| x.as_array())
    else {
        return Vec::new();
    };
    list.iter()
        .take(4)
        .filter_map(|s| {
            let id = s.get("id")?.as_i64()?;
            let thumb = s.get("path_thumbnail").or_else(|| s.get("path_full"))?.as_str()?.to_string();
            let full = s.get("path_full").or_else(|| s.get("path_thumbnail"))?.as_str()?.to_string();
            Some(ScreenshotItem { id, thumb, full })
        })
        .collect()
}

pub async fn fetch_hltb(db: &Database, title: &str) -> Option<Value> {
    let clean = title.to_lowercase().trim().to_string();
    if clean.is_empty() {
        return None;
    }
    if let Ok(Some(cached)) = db.with_conn(|c| {
        c.query_row(
            "SELECT payload_json FROM hltb_cache WHERE title_key = ?1",
            params![clean],
            |r| r.get::<_, String>(0),
        )
        .optional()
        .map_err(Into::into)
    }) {
        if let Ok(v) = serde_json::from_str::<Value>(&cached) {
            return Some(v);
        }
    }
    None
}
