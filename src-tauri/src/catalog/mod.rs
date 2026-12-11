use crate::db::Database;
use crate::error::{AppError, AppResult};
use crate::paths::AppPaths;
use chrono::Utc;
use rusqlite::params;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogSource {
    pub id: String,
    pub name: String,
    pub url: String,
    pub file_name: Option<String>,
    pub enabled: bool,
    pub is_official: bool,
    pub item_count: i64,
    pub last_sync: Option<String>,
    pub created_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogGameRow {
    pub id: String,
    pub source_id: String,
    pub source_name: String,
    pub title: String,
    pub clean_title: String,
    pub canonical_key: String,
    pub platform: String,
    pub year: Option<i64>,
    pub rating: Option<f64>,
    pub genre: Option<String>,
    pub file_size: Option<String>,
    pub timestamp: i64,
    pub popularity: f64,
    pub uris: Vec<String>,
    pub tags: Vec<String>,
    pub is_recomp: bool,
    pub has_recomp: bool,
    pub cover_url: Option<String>,
    pub banner_url: Option<String>,
    pub logo_url: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AddSourceResult {
    pub success: bool,
    pub cloudflare: bool,
    pub message: Option<String>,
    pub source: Option<CatalogSource>,
    pub total_games: i64,
}

pub fn list_sources(db: &Database) -> AppResult<Vec<CatalogSource>> {
    db.with_conn(|c| {
        let mut stmt = c.prepare(
            "SELECT id, name, url, file_name, enabled, is_official, item_count, last_sync, created_at
             FROM sources ORDER BY created_at DESC",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok(CatalogSource {
                id: r.get(0)?,
                name: r.get(1)?,
                url: r.get(2)?,
                file_name: r.get(3)?,
                enabled: r.get::<_, i64>(4)? != 0,
                is_official: r.get::<_, i64>(5)? != 0,
                item_count: r.get(6)?,
                last_sync: r.get(7)?,
                created_at: r.get(8)?,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    })
}

pub async fn add_remote_source(
    db: &Database,
    paths: &AppPaths,
    name: &str,
    url: &str,
) -> AppResult<AddSourceResult> {
    let clean_url = url.trim();
    if !clean_url.starts_with("http://") && !clean_url.starts_with("https://") {
        return Err(AppError::Validation("Source URL must start with http:// or https://".into()));
    }

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .user_agent("AZMEUS/2.0")
        .build()?;

    let resp = client.get(clean_url).send().await?;
    let status = resp.status();
    let body = resp.text().await?;

    if status.as_u16() == 403
        || body.contains("cf-turnstile")
        || body.contains("Just a moment...")
        || body.contains("Checking your browser")
    {
        return Ok(AddSourceResult {
            success: false,
            cloudflare: true,
            message: Some("Cloudflare challenge detected".into()),
            source: None,
            total_games: 0,
        });
    }
    if !status.is_success() {
        return Err(AppError::Internal(format!("HTTP {} fetching source", status)));
    }

    let raw_json: Value = serde_json::from_str(&body)?;
    import_source_value(db, paths, name, clean_url, raw_json)
}

pub fn import_local_source_json(
    db: &Database,
    paths: &AppPaths,
    name: &str,
    raw_json_str: &str,
    url_hint: Option<&str>,
) -> AppResult<AddSourceResult> {
    let raw_json: Value = serde_json::from_str(raw_json_str)?;
    let url = url_hint.unwrap_or("local://imported");
    import_source_value(db, paths, name, url, raw_json)
}

fn import_source_value(
    db: &Database,
    paths: &AppPaths,
    name: &str,
    url: &str,
    raw_json: Value,
) -> AppResult<AddSourceResult> {
    let items = extract_downloads(&raw_json);
    let src_id = format!("src_{}", Utc::now().timestamp_millis());
    let file_name = format!("{}.json", src_id);
    let dest_file = paths.sources_dir.join(&file_name);
    std::fs::write(&dest_file, serde_json::to_string(&raw_json)?)?;

    let src = CatalogSource {
        id: src_id.clone(),
        name: if name.trim().is_empty() {
            raw_json
                .get("name")
                .and_then(|v| v.as_str())
                .unwrap_or("External Source")
                .to_string()
        } else {
            name.trim().to_string()
        },
        url: url.to_string(),
        file_name: Some(file_name),
        enabled: true,
        is_official: false,
        item_count: items.len() as i64,
        last_sync: Some(Utc::now().to_rfc3339()),
        created_at: Some(Utc::now().to_rfc3339()),
    };

    db.with_conn(|c| {
        c.execute(
            "INSERT INTO sources (id, name, url, file_name, enabled, is_official, item_count, last_sync, created_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)",
            params![
                src.id,
                src.name,
                src.url,
                src.file_name,
                1,
                0,
                src.item_count,
                src.last_sync,
                src.created_at,
            ],
        )?;
        Ok(())
    })?;

    rebuild_catalog_table(db, paths)?;

    Ok(AddSourceResult {
        success: true,
        cloudflare: false,
        message: Some(format!("Imported {} entries", src.item_count)),
        total_games: src.item_count,
        source: Some(src),
    })
}

pub fn toggle_source(db: &Database, paths: &AppPaths, source_id: &str) -> AppResult<bool> {
    let next_enabled = db.with_conn(|c| {
        let cur: i64 = c.query_row(
            "SELECT enabled FROM sources WHERE id = ?1",
            params![source_id],
            |r| r.get(0),
        )?;
        let next = if cur != 0 { 0 } else { 1 };
        c.execute("UPDATE sources SET enabled = ?1 WHERE id = ?2", params![next, source_id])?;
        Ok(next != 0)
    })?;
    rebuild_catalog_table(db, paths)?;
    Ok(next_enabled)
}

pub fn delete_source(db: &Database, paths: &AppPaths, source_id: &str) -> AppResult<()> {
    let fname: Option<String> = db.with_conn(|c| {
        let f: Option<String> = c
            .query_row("SELECT file_name FROM sources WHERE id = ?1", params![source_id], |r| r.get(0))
            .ok()
            .flatten();
        c.execute("DELETE FROM sources WHERE id = ?1", params![source_id])?;
        c.execute("DELETE FROM catalog_games WHERE source_id = ?1", params![source_id])?;
        Ok(f)
    })?;
    if let Some(f) = fname {
        let _ = std::fs::remove_file(paths.sources_dir.join(f));
    }
    Ok(())
}

pub fn delete_all_sources(db: &Database, paths: &AppPaths) -> AppResult<()> {
    db.with_conn(|c| {
        c.execute("DELETE FROM sources", [])?;
        c.execute("DELETE FROM catalog_games", [])?;
        Ok(())
    })?;
    if let Ok(entries) = std::fs::read_dir(&paths.sources_dir) {
        for ent in entries.flatten() {
            if ent.path().is_file() {
                let _ = std::fs::remove_file(ent.path());
            }
        }
    }
    Ok(())
}

pub async fn sync_single_source(db: &Database, paths: &AppPaths, source_id: &str) -> AppResult<i64> {
    let src = list_sources(db)?
        .into_iter()
        .find(|s| s.id == source_id)
        .ok_or_else(|| AppError::NotFound(format!("Source not found: {}", source_id)))?;
    if !src.url.starts_with("http://") && !src.url.starts_with("https://") {
        return Ok(src.item_count);
    }
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(12))
        .user_agent("AZMEUS/2.0")
        .build()?;
    let resp = client.get(&src.url).send().await?;
    if !resp.status().is_success() {
        return Err(AppError::Internal(format!("HTTP {} syncing source", resp.status())));
    }
    let raw: Value = resp.json().await?;
    let items = extract_downloads(&raw);
    if let Some(fname) = &src.file_name {
        let _ = std::fs::write(paths.sources_dir.join(fname), serde_json::to_string(&raw)?);
    }
    let count = items.len() as i64;
    db.with_conn(|c| {
        c.execute(
            "UPDATE sources SET item_count = ?1, last_sync = ?2 WHERE id = ?3",
            params![count, Utc::now().to_rfc3339(), source_id],
        )?;
        Ok(())
    })?;
    rebuild_catalog_table(db, paths)?;
    Ok(count)
}

pub async fn refresh_all_sources(db: &Database, paths: &AppPaths) -> AppResult<i64> {
    let sources = list_sources(db)?;
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(6))
        .user_agent("AZMEUS/2.0")
        .build()?;

    for src in sources.into_iter().filter(|s| s.enabled && (s.url.starts_with("http://") || s.url.starts_with("https://"))) {
        if let Ok(resp) = client.get(&src.url).send().await {
            if resp.status().is_success() {
                if let Ok(raw) = resp.json::<Value>().await {
                    let items = extract_downloads(&raw);
                    if let Some(fname) = &src.file_name {
                        let _ = std::fs::write(paths.sources_dir.join(fname), serde_json::to_string(&raw).unwrap_or_default());
                    }
                    let _ = db.with_conn(|c| {
                        c.execute(
                            "UPDATE sources SET item_count = ?1, last_sync = ?2 WHERE id = ?3",
                            params![items.len() as i64, Utc::now().to_rfc3339(), src.id],
                        )?;
                        Ok(())
                    });
                }
            }
        }
    }
    rebuild_catalog_table(db, paths)
}

pub fn detect_downloaded_source(db: &Database, paths: &AppPaths, name: &str, url: Option<&str>) -> AppResult<AddSourceResult> {
    let dl_dir = dirs::download_dir().unwrap_or_else(|| PathBuf::from("."));
    let now = std::time::SystemTime::now();
    let mut newest: Option<(std::time::SystemTime, PathBuf)> = None;
    if let Ok(entries) = std::fs::read_dir(&dl_dir) {
        for ent in entries.flatten() {
            let p = ent.path();
            if p.is_file() && p.extension().and_then(|e| e.to_str()) == Some("json") {
                if let Ok(meta) = p.metadata() {
                    if let Ok(mtime) = meta.modified() {
                        if let Ok(age) = now.duration_since(mtime) {
                            if age.as_secs() <= 180 && newest.as_ref().map(|(t, _)| mtime > *t).unwrap_or(true) {
                                newest = Some((mtime, p));
                            }
                        }
                    }
                }
            }
        }
    }
    let Some((_, file_path)) = newest else {
        return Ok(AddSourceResult {
            success: false,
            cloudflare: false,
            message: Some("No recent JSON file detected in Downloads".into()),
            source: None,
            total_games: 0,
        });
    };
    let raw_str = std::fs::read_to_string(&file_path)?;
    import_local_source_json(db, paths, name, &raw_str, url)
}

pub fn rebuild_catalog_table(db: &Database, paths: &AppPaths) -> AppResult<i64> {
    let sources = list_sources(db)?;
    let mut total = 0i64;
    db.with_conn(|c| {
        let tx = c.transaction()?;
        tx.execute("DELETE FROM catalog_games", [])?;
        for src in sources.iter().filter(|s| s.enabled) {
            let Some(fname) = &src.file_name else { continue; };
            let fp = paths.sources_dir.join(fname);
            if !fp.exists() {
                continue;
            }
            let Ok(raw_str) = std::fs::read_to_string(&fp) else { continue; };
            let Ok(raw_val) = serde_json::from_str::<Value>(&raw_str) else { continue; };
            let items = extract_downloads(&raw_val);
            for (idx, item) in items.iter().enumerate() {
                let title = item.get("title").and_then(|v| v.as_str()).unwrap_or("").trim();
                if title.is_empty() {
                    continue;
                }
                let id = format!("{}_{}", src.id, idx);
                let clean = title.to_lowercase();
                let uris = item
                    .get("uris")
                    .and_then(|v| v.as_array())
                    .map(|arr| {
                        arr.iter()
                            .filter_map(|u| u.as_str().map(String::from))
                            .collect::<Vec<_>>()
                    })
                    .unwrap_or_default();
                let file_size = item.get("fileSize").and_then(|v| v.as_str()).map(String::from);
                let _ = tx.execute(
                    "INSERT OR REPLACE INTO catalog_games (
                        id, source_id, source_name, title, clean_title, canonical_key,
                        platform, year, rating, genre, file_size, timestamp, popularity,
                        uris_json, tags_json, is_recomp, has_recomp
                     ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,'[]',0,0)",
                    params![
                        id,
                        src.id,
                        src.name,
                        title,
                        clean,
                        clean,
                        "pc",
                        2024,
                        4.5f64,
                        "Action",
                        file_size,
                        0i64,
                        0.0f64,
                        serde_json::to_string(&uris).unwrap_or_else(|_| "[]".into()),
                    ],
                );
                total += 1;
            }
        }
        tx.commit()?;
        Ok(total)
    })
}

pub fn query_catalog(
    db: &Database,
    search: Option<&str>,
    source_id: Option<&str>,
    platform: Option<&str>,
    limit: i64,
    offset: i64,
) -> AppResult<Vec<CatalogGameRow>> {
    db.with_conn(|c| {
        let mut sql = String::from(
            "SELECT id, source_id, source_name, title, clean_title, canonical_key, platform,
                    year, rating, genre, file_size, timestamp, popularity, uris_json, tags_json,
                    is_recomp, has_recomp, cover_url, banner_url, logo_url
             FROM catalog_games WHERE 1=1",
        );
        let mut bind_vals: Vec<String> = Vec::new();
        if let Some(q) = search.map(str::trim).filter(|s| !s.is_empty()) {
            sql.push_str(&format!(" AND clean_title LIKE ?{}", bind_vals.len() + 1));
            bind_vals.push(format!("%{}%", q.to_lowercase()));
        }
        if let Some(sid) = source_id.filter(|s| !s.is_empty() && *s != "all") {
            sql.push_str(&format!(" AND source_id = ?{}", bind_vals.len() + 1));
            bind_vals.push(sid.to_string());
        }
        if let Some(plat) = platform.filter(|s| !s.is_empty() && *s != "all") {
            sql.push_str(&format!(" AND platform = ?{}", bind_vals.len() + 1));
            bind_vals.push(plat.to_string());
        }
        sql.push_str(&format!(" ORDER BY popularity DESC, title ASC LIMIT {} OFFSET {}", limit.max(1).min(50000), offset.max(0)));

        let mut stmt = c.prepare(&sql)?;
        let params_refs: Vec<&dyn rusqlite::ToSql> = bind_vals.iter().map(|s| s as &dyn rusqlite::ToSql).collect();
        let rows = stmt.query_map(params_refs.as_slice(), |r| {
            let uris_s: String = r.get(13)?;
            let tags_s: String = r.get(14)?;
            Ok(CatalogGameRow {
                id: r.get(0)?,
                source_id: r.get(1)?,
                source_name: r.get(2)?,
                title: r.get(3)?,
                clean_title: r.get(4)?,
                canonical_key: r.get(5)?,
                platform: r.get(6)?,
                year: r.get(7)?,
                rating: r.get(8)?,
                genre: r.get(9)?,
                file_size: r.get(10)?,
                timestamp: r.get(11)?,
                popularity: r.get(12)?,
                uris: serde_json::from_str(&uris_s).unwrap_or_default(),
                tags: serde_json::from_str(&tags_s).unwrap_or_default(),
                is_recomp: r.get::<_, i64>(15)? != 0,
                has_recomp: r.get::<_, i64>(16)? != 0,
                cover_url: r.get(17)?,
                banner_url: r.get(18)?,
                logo_url: r.get(19)?,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    })
}

fn extract_downloads(raw: &Value) -> Vec<Value> {
    if let Some(arr) = raw.get("downloads").and_then(|v| v.as_array()) {
        return arr.clone();
    }
    if let Some(arr) = raw.as_array() {
        return arr.clone();
    }
    Vec::new()
}
