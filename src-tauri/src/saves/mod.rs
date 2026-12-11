pub mod cloud;

use crate::db::Database;
use crate::error::{AppError, AppResult};
use crate::paths::AppPaths;
use chrono::Utc;
use rusqlite::{OptionalExtension, params};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::HashSet;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DetectedSavePath {
    pub path: String,
    pub is_directory: bool,
    pub is_custom_mapped: bool,
    pub size_bytes: u64,
    pub last_modified: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveSnapshotInfo {
    pub file: String,
    pub size: u64,
    pub created_at: String,
    pub sha256: Option<String>,
    pub pinned: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct SaveMeta {
    #[serde(default)]
    pub title: Option<String>,
    #[serde(default)]
    pub portable_save_path: Option<String>,
    #[serde(default)]
    pub pinned: Vec<String>,
    #[serde(default)]
    pub hashes: std::collections::HashMap<String, String>,
    #[serde(default)]
    pub last_synced_at: Option<String>,
    #[serde(default)]
    pub last_synced_sha256: Option<String>,
}

pub fn detect_save_paths(
    db: &Database,
    title: &str,
    game_id: Option<&str>,
    working_dir: Option<&str>,
    exe_path: Option<&str>,
) -> AppResult<Vec<DetectedSavePath>> {
    let mut out = Vec::new();
    let mut seen = HashSet::new();

    // 1. Check custom save_mappings in SQLite
    let mapped_path: Option<String> = db.with_conn(|c| {
        if let Some(gid) = game_id.filter(|s| !s.is_empty()) {
            if let Some(p) = c
                .query_row(
                    "SELECT save_path FROM save_mappings WHERE game_id = ?1",
                    params![gid],
                    |r| r.get::<_, String>(0),
                )
                .optional()?
            {
                return Ok(Some(p));
            }
        }
        if !title.trim().is_empty() {
            if let Some(p) = c
                .query_row(
                    "SELECT save_path FROM save_mappings WHERE LOWER(title) = LOWER(?1) LIMIT 1",
                    params![title.trim()],
                    |r| r.get::<_, String>(0),
                )
                .optional()?
            {
                return Ok(Some(p));
            }
        }
        Ok(None)
    })?;

    if let Some(mp) = mapped_path {
        let expanded = expand_portable_path(&mp);
        let pb = PathBuf::from(&expanded);
        if pb.exists() {
            if let Ok(meta) = pb.metadata() {
                let norm = pb.to_string_lossy().to_string();
                seen.insert(norm.to_lowercase());
                out.push(DetectedSavePath {
                    path: norm,
                    is_directory: meta.is_dir(),
                    is_custom_mapped: true,
                    size_bytes: meta.len(),
                    last_modified: meta
                        .modified()
                        .ok()
                        .map(|t| chrono::DateTime::<Utc>::from(t).to_rfc3339())
                        .unwrap_or_default(),
                });
            }
        }
    }

    // 2. Scan portable / Recomp / standard Windows save roots
    let user_prof = std::env::var("USERPROFILE").unwrap_or_else(|_| r"C:\Users\User".into());
    let app_data = std::env::var("APPDATA").unwrap_or_else(|_| format!(r"{}\AppData\Roaming", user_prof));
    let local_app_data = std::env::var("LOCALAPPDATA").unwrap_or_else(|_| format!(r"{}\AppData\Local", user_prof));
    let local_low = format!(r"{}\AppData\LocalLow", user_prof);
    let public_docs = format!(r"{}\Documents", std::env::var("PUBLIC").unwrap_or_else(|_| r"C:\Users\Public".into()));

    let mut candidates: Vec<PathBuf> = Vec::new();
    for base in [
        exe_path.and_then(|e| Path::new(e).parent()).map(|p| p.to_path_buf()),
        working_dir.filter(|s| !s.is_empty()).map(PathBuf::from),
    ]
    .into_iter()
    .flatten()
    {
        for sub in ["saves", "save", "SaveData", "SaveGames", "Saved", r"user\save", r"user\saves"] {
            candidates.push(base.join(sub));
        }
    }

    let clean_title: String = title
        .chars()
        .filter(|c| c.is_alphanumeric() || *c == ' ')
        .collect::<String>()
        .trim()
        .to_string();

    if !clean_title.is_empty() {
        let compact = clean_title.replace(' ', "");
        for tv in [title.trim(), clean_title.as_str(), compact.as_str()] {
            if tv.is_empty() {
                continue;
            }
            candidates.push(PathBuf::from(&user_prof).join("Saved Games").join(tv));
            candidates.push(PathBuf::from(&app_data).join(tv));
            candidates.push(PathBuf::from(&local_app_data).join(tv));
            candidates.push(PathBuf::from(&local_low).join(tv));
            candidates.push(PathBuf::from(&user_prof).join("Documents").join("My Games").join(tv));
            candidates.push(PathBuf::from(&user_prof).join("Documents").join(tv));
        }

        // Steam AppID based emulator save folders
        if let Ok(Some(app_id)) = db.with_conn(|c| {
            c.query_row(
                "SELECT app_id FROM steam_appids_cache WHERE title_key = ?1 LIMIT 1",
                params![clean_title.to_lowercase()],
                |r| r.get::<_, String>(0),
            )
            .optional()
            .map_err(Into::into)
        }) {
            candidates.push(PathBuf::from(&app_data).join("Goldberg SteamEmu Saves").join(&app_id));
            candidates.push(PathBuf::from(&app_data).join("GSE Saves").join(&app_id));
            candidates.push(PathBuf::from(&public_docs).join("Steam").join("RUNE").join(&app_id));
            candidates.push(PathBuf::from(&app_data).join("Steam").join("RUNE").join(&app_id));
            candidates.push(PathBuf::from(&public_docs).join("OnlineFix").join(&app_id).join("Saves"));
            candidates.push(PathBuf::from(&public_docs).join("OnlineFix").join(&app_id));
            candidates.push(PathBuf::from(&public_docs).join("Steam").join("CODEX").join(&app_id));
            candidates.push(PathBuf::from(&public_docs).join("EMPRESS").join(&app_id));
            candidates.push(PathBuf::from(&app_data).join("FLT").join(&app_id));
        }
    }

    for cand in candidates {
        if !cand.exists() || !cand.is_dir() {
            continue;
        }
        let has_entries = std::fs::read_dir(&cand).map(|mut it| it.next().is_some()).unwrap_or(false);
        if !has_entries {
            continue;
        }
        let norm = cand.to_string_lossy().to_string();
        if !seen.insert(norm.to_lowercase()) {
            continue;
        }
        if let Ok(meta) = cand.metadata() {
            out.push(DetectedSavePath {
                path: norm,
                is_directory: true,
                is_custom_mapped: false,
                size_bytes: meta.len(),
                last_modified: meta
                    .modified()
                    .ok()
                    .map(|t| chrono::DateTime::<Utc>::from(t).to_rfc3339())
                    .unwrap_or_default(),
            });
        }
    }

    Ok(out)
}

pub fn create_backup_snapshot(
    db: &Database,
    paths: &AppPaths,
    id: &str,
    title: &str,
    save_path: &str,
    max_snapshots: usize,
) -> AppResult<Vec<SaveSnapshotInfo>> {
    let src = PathBuf::from(save_path);
    if !src.exists() {
        return Err(AppError::NotFound(format!("Save path does not exist: {}", save_path)));
    }
    let safe_id = sanitize_id(id);
    let target_dir = paths.saves_backup_dir.join(&safe_id);
    std::fs::create_dir_all(&target_dir)?;

    let zip_name = format!("save_{}.zip", Utc::now().timestamp_millis());
    let zip_path = target_dir.join(&zip_name);
    zip_directory(&src, &zip_path, true)?;

    let sha = compute_sha256(&zip_path)?;
    let mut meta = load_meta(&target_dir);
    meta.title = Some(title.to_string());
    meta.portable_save_path = Some(tokenize_windows_path(save_path));
    meta.hashes.insert(zip_name, sha);
    save_meta(&target_dir, &meta)?;

    db.with_conn(|c| {
        c.execute(
            "INSERT INTO save_mappings (game_id, save_path, title, updated_at) VALUES (?1,?2,?3,?4)
             ON CONFLICT(game_id) DO UPDATE SET save_path = excluded.save_path, title = excluded.title, updated_at = excluded.updated_at",
            params![id, tokenize_windows_path(save_path), title, Utc::now().to_rfc3339()],
        )?;
        Ok(())
    })?;

    rotate_and_list(&target_dir, max_snapshots.max(1))
}

pub fn list_snapshots(paths: &AppPaths, id: &str, max_snapshots: usize) -> AppResult<Vec<SaveSnapshotInfo>> {
    let safe_id = sanitize_id(id);
    let target_dir = paths.saves_backup_dir.join(&safe_id);
    if !target_dir.exists() {
        return Ok(Vec::new());
    }
    rotate_and_list(&target_dir, max_snapshots.max(1))
}

pub fn pin_snapshot(paths: &AppPaths, id: &str, backup_file: &str, pinned: bool) -> AppResult<Vec<SaveSnapshotInfo>> {
    let safe_id = sanitize_id(id);
    let safe_file = Path::new(backup_file)
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| AppError::Validation("Invalid snapshot filename".into()))?
        .to_string();
    let target_dir = paths.saves_backup_dir.join(&safe_id);
    let mut meta = load_meta(&target_dir);
    if pinned {
        if !meta.pinned.contains(&safe_file) {
            meta.pinned.push(safe_file);
        }
    } else {
        meta.pinned.retain(|f| f != &safe_file);
    }
    save_meta(&target_dir, &meta)?;
    rotate_and_list(&target_dir, 5)
}

pub fn restore_snapshot(
    paths: &AppPaths,
    id: &str,
    backup_file: &str,
    target_path: &str,
) -> AppResult<Option<String>> {
    let safe_id = sanitize_id(id);
    let safe_file = Path::new(backup_file)
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| AppError::Validation("Invalid snapshot filename".into()))?;
    let backup_dir = paths.saves_backup_dir.join(&safe_id);
    let zip_path = backup_dir.join(safe_file);
    if !zip_path.exists() {
        return Err(AppError::NotFound("Backup snapshot not found".into()));
    }

    let dest = PathBuf::from(target_path);
    let mut safety_file = None;
    if dest.exists() {
        let has_files = std::fs::read_dir(&dest).map(|mut it| it.next().is_some()).unwrap_or(false);
        if has_files {
            let sf_name = format!("pre_restore_{}.zip", Utc::now().timestamp_millis());
            let sf_path = backup_dir.join(&sf_name);
            if zip_directory(&dest, &sf_path, false).is_ok() {
                if let Ok(sha) = compute_sha256(&sf_path) {
                    let mut meta = load_meta(&backup_dir);
                    meta.hashes.insert(sf_name.clone(), sha);
                    let _ = save_meta(&backup_dir, &meta);
                }
                safety_file = Some(sf_name);
            }
        }
    } else {
        std::fs::create_dir_all(&dest)?;
    }

    let f = std::fs::File::open(&zip_path)?;
    let mut archive = zip::ZipArchive::new(f).map_err(|e| AppError::Archive(e.to_string()))?;
    archive.extract(&dest).map_err(|e| AppError::Archive(e.to_string()))?;
    Ok(safety_file)
}

fn rotate_and_list(dir: &Path, max_snapshots: usize) -> AppResult<Vec<SaveSnapshotInfo>> {
    let meta = load_meta(dir);
    let mut snaps: Vec<(u128, SaveSnapshotInfo)> = Vec::new();
    if let Ok(entries) = std::fs::read_dir(dir) {
        for ent in entries.flatten() {
            let p = ent.path();
            if p.extension().and_then(|e| e.to_str()) != Some("zip") {
                continue;
            }
            let fname = p.file_name().and_then(|n| n.to_str()).unwrap_or("").to_string();
            let st = match p.metadata() {
                Ok(m) => m,
                Err(_) => continue,
            };
            let mtime = st
                .modified()
                .ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_millis())
                .unwrap_or(0);
            let created_at = st
                .modified()
                .ok()
                .map(|t| chrono::DateTime::<Utc>::from(t).to_rfc3339())
                .unwrap_or_default();
            let pinned = meta.pinned.contains(&fname);
            snaps.push((
                mtime,
                SaveSnapshotInfo {
                    sha256: meta.hashes.get(&fname).cloned(),
                    file: fname,
                    size: st.len(),
                    created_at,
                    pinned,
                },
            ));
        }
    }
    snaps.sort_by(|a, b| b.0.cmp(&a.0));

    let mut unpinned_kept = 0usize;
    let mut final_list = Vec::new();
    for (_, s) in snaps {
        if s.pinned || unpinned_kept < max_snapshots {
            if !s.pinned {
                unpinned_kept += 1;
            }
            final_list.push(s);
        } else {
            let _ = std::fs::remove_file(dir.join(&s.file));
        }
    }
    Ok(final_list)
}

fn zip_directory(src: &Path, dest_zip: &Path, exclude_temp: bool) -> AppResult<()> {
    let f = std::fs::File::create(dest_zip)?;
    let mut zip = zip::ZipWriter::new(f);
    let options = zip::write::SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);

    if src.is_file() {
        let name = src.file_name().and_then(|n| n.to_str()).unwrap_or("save.bin");
        zip.start_file(name, options).map_err(|e| AppError::Archive(e.to_string()))?;
        let mut rf = std::fs::File::open(src)?;
        let mut buf = Vec::new();
        rf.read_to_end(&mut buf)?;
        zip.write_all(&buf)?;
    } else {
        add_dir_to_zip(src, src, &mut zip, options, exclude_temp)?;
    }
    zip.finish().map_err(|e| AppError::Archive(e.to_string()))?;
    Ok(())
}

fn add_dir_to_zip<W: Write + std::io::Seek>(
    base: &Path,
    cur: &Path,
    zip: &mut zip::ZipWriter<W>,
    options: zip::write::SimpleFileOptions,
    exclude_temp: bool,
) -> AppResult<()> {
    let entries = std::fs::read_dir(cur)?;
    for ent in entries.flatten() {
        let p = ent.path();
        let name_lower = p.file_name().and_then(|n| n.to_str()).unwrap_or("").to_lowercase();
        if p.is_dir() {
            if exclude_temp && matches!(name_lower.as_str(), "cache" | "crashdumps" | "gpucache" | "shadercache") {
                continue;
            }
            add_dir_to_zip(base, &p, zip, options, exclude_temp)?;
        } else if p.is_file() {
            if exclude_temp && (name_lower.ends_with(".log") || name_lower.ends_with(".tmp") || name_lower == "thumbs.db") {
                continue;
            }
            let rel = p.strip_prefix(base).unwrap_or(&p).to_string_lossy().replace('\\', "/");
            zip.start_file(rel, options).map_err(|e| AppError::Archive(e.to_string()))?;
            let mut rf = std::fs::File::open(&p)?;
            std::io::copy(&mut rf, zip)?;
        }
    }
    Ok(())
}

fn compute_sha256(path: &Path) -> AppResult<String> {
    let mut f = std::fs::File::open(path)?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 8192];
    loop {
        let n = f.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(format!("{:x}", hasher.finalize()))
}

fn load_meta(dir: &Path) -> SaveMeta {
    let fp = dir.join("_meta.json");
    std::fs::read_to_string(fp)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

fn save_meta(dir: &Path, meta: &SaveMeta) -> AppResult<()> {
    std::fs::create_dir_all(dir)?;
    std::fs::write(dir.join("_meta.json"), serde_json::to_string_pretty(meta)?)?;
    Ok(())
}

fn sanitize_id(id: &str) -> String {
    id.chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' { c } else { '_' })
        .collect()
}

pub fn expand_portable_path(raw: &str) -> String {
    let mut out = raw.to_string();
    if let Ok(up) = std::env::var("USERPROFILE") {
        out = out.replace("%USERPROFILE%", &up);
    }
    if let Ok(ad) = std::env::var("APPDATA") {
        out = out.replace("%APPDATA%", &ad);
    }
    if let Ok(lad) = std::env::var("LOCALAPPDATA") {
        out = out.replace("%LOCALAPPDATA%", &lad);
    }
    out
}

pub fn tokenize_windows_path(raw: &str) -> String {
    let mut out = raw.to_string();
    for (env_k, token) in [
        ("APPDATA", "%APPDATA%"),
        ("LOCALAPPDATA", "%LOCALAPPDATA%"),
        ("USERPROFILE", "%USERPROFILE%"),
    ] {
        if let Ok(val) = std::env::var(env_k) {
            if out.to_lowercase().starts_with(&val.to_lowercase()) {
                out = format!("{}{}", token, &out[val.len()..]);
                break;
            }
        }
    }
    out
}
