use crate::db::Database;
use crate::error::AppResult;
use chrono::{DateTime, Utc};
use rusqlite::{OptionalExtension, params};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AchievementEntry {
    pub id: String,
    pub name: String,
    pub title: String,
    pub display_name: String,
    pub description: String,
    pub icon: Option<String>,
    pub icongray: Option<String>,
    pub points: i64,
    pub xp: i64,
    pub global_unlock_percentage: Option<f64>,
    pub rarity: String,
    pub hidden: bool,
    pub unlocked: bool,
    pub unlock_time: Option<i64>,
    pub unlock_date: Option<String>,
    pub source: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameAchievementsResponse {
    pub success: bool,
    pub app_id: Option<String>,
    pub game_title: String,
    pub total: usize,
    pub unlocked_count: usize,
    pub completion_percentage: usize,
    pub total_points: i64,
    pub achievements: Vec<AchievementEntry>,
}

#[derive(Debug, Clone)]
pub struct LocalUnlock {
    pub name: String,
    pub unlock_time: Option<i64>,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct CachedSchemaItem {
    pub name: String,
    pub display_name: String,
    pub description: String,
    pub icon: Option<String>,
    pub icongray: Option<String>,
    pub points: i64,
    pub global_unlock_percentage: Option<f64>,
    pub hidden: bool,
}

pub async fn resolve_steam_app_id(
    db: &Database,
    title: &str,
    executable_path: Option<&str>,
    working_dir: Option<&str>,
    platform: Option<&str>,
) -> Option<String> {
    // 1. Check local game directories for steam_appid.txt or emulator .ini
    let mut dirs_to_check = Vec::new();
    if let Some(wd) = working_dir.filter(|s| !s.trim().is_empty()) {
        dirs_to_check.push(PathBuf::from(wd));
    }
    if let Some(ep) = executable_path.filter(|s| !s.trim().is_empty()) {
        let p = Path::new(ep);
        if let Some(parent) = p.parent() {
            dirs_to_check.push(parent.to_path_buf());
            if let Some(gp) = parent.parent() {
                dirs_to_check.push(gp.to_path_buf());
            }
        }
    }

    for dir in dirs_to_check {
        if !dir.exists() {
            continue;
        }
        for txt in [
            dir.join("steam_appid.txt"),
            dir.join("steam_settings").join("steam_appid.txt"),
            dir.join("steam_settings").join("settings").join("app_id.txt"),
        ] {
            if let Ok(raw) = std::fs::read_to_string(&txt) {
                let id = raw.trim();
                if !id.is_empty() && id.chars().all(|c| c.is_ascii_digit()) {
                    return Some(id.to_string());
                }
            }
        }
        for ini in [
            "OnlineFix.ini",
            "steam_api.ini",
            "steam_api64.ini",
            "steam_emu.ini",
            "flt.ini",
            "hlm.ini",
            "SmartSteamEmu.ini",
        ] {
            if let Ok(raw) = std::fs::read_to_string(dir.join(ini)) {
                for line in raw.lines() {
                    let lower = line.to_lowercase();
                    if lower.contains("realappid") || lower.contains("steamappid") || lower.contains("appid") {
                        if let Some(val) = line.split('=').nth(1) {
                            let digits: String = val.trim().chars().take_while(|c| c.is_ascii_digit()).collect();
                            if !digits.is_empty() {
                                return Some(digits);
                            }
                        }
                    }
                }
            }
        }
    }

    // 2. Skip Steam Store search for console/recomp platforms
    if let Some(plat) = platform {
        let p = plat.to_lowercase();
        if matches!(
            p.as_str(),
            "recomp" | "n64" | "ps1" | "ps2" | "ps3" | "ps4" | "ps5" | "psp" | "psv" | "ns" | "ns2" | "wii" | "wiiu" | "gc" | "3ds" | "nds" | "x360" | "xbox" | "dc"
        ) {
            return None;
        }
    }

    let clean_key = clean_search_title(title);
    if clean_key.is_empty() {
        return None;
    }

    // 3. Check SQLite steam_appids_cache
    if let Ok(Some(cached)) = db.with_conn(|c| {
        c.query_row(
            "SELECT app_id FROM steam_appids_cache WHERE title_key = ?1",
            params![clean_key],
            |r| r.get::<_, String>(0),
        )
        .optional()
        .map_err(Into::into)
    }) {
        return Some(cached);
    }

    // 4. Query Steam Store Search with strict sequel & Roman numeral matching
    let url = format!(
        "https://store.steampowered.com/api/storesearch/?term={}&l=english&cc=US",
        urlencoding::encode(&clean_key)
    );
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(6))
        .user_agent("Mozilla/5.0")
        .build()
        .ok()?;
    let resp = client.get(&url).send().await.ok()?;
    if !resp.status().is_success() {
        return None;
    }
    let json: serde_json::Value = resp.json().await.ok()?;
    let items = json.get("items")?.as_array()?;

    let mut best_id: Option<String> = None;
    let mut best_score = -1.0f64;
    for it in items {
        let cand_name = it.get("name").and_then(|v| v.as_str()).unwrap_or("");
        let score = score_steam_candidate(cand_name, &clean_key);
        if score > best_score {
            best_score = score;
            best_id = it.get("id").and_then(|v| v.as_i64()).map(|id| id.to_string());
        }
    }

    if let Some(id) = &best_id {
        if best_score > 0.0 {
            let _ = db.with_conn(|c| {
                c.execute(
                    "INSERT OR REPLACE INTO steam_appids_cache (title_key, app_id) VALUES (?1, ?2)",
                    params![clean_key, id],
                )?;
                Ok(())
            });
            return Some(id.clone());
        }
    }
    None
}

pub async fn get_game_achievements(
    db: &Database,
    title: &str,
    app_id_override: Option<&str>,
    executable_path: Option<&str>,
    working_dir: Option<&str>,
    platform: Option<&str>,
) -> AppResult<GameAchievementsResponse> {
    let app_id = match app_id_override.filter(|s| !s.is_empty() && s.chars().all(|c| c.is_ascii_digit())) {
        Some(id) => Some(id.to_string()),
        None => resolve_steam_app_id(db, title, executable_path, working_dir, platform).await,
    };

    let game_dir = working_dir
        .filter(|s| !s.is_empty())
        .map(PathBuf::from)
        .or_else(|| executable_path.and_then(|e| Path::new(e).parent()).map(|p| p.to_path_buf()));

    let mut entries = Vec::new();
    if let Some(aid) = &app_id {
        let schema = fetch_steam_schema(db, aid, game_dir.as_deref()).await;
        let unlocks = scan_unlocked_for_app(aid, game_dir.as_deref());
        for s in schema {
            let u = unlocks.get(&s.name.to_lowercase());
            let unlocked = u.is_some();
            let unlock_time = u.and_then(|x| x.unlock_time);
            let unlock_date = unlock_time.and_then(|ts| {
                DateTime::from_timestamp(ts, 0).map(|dt| dt.format("%d/%m/%Y %H:%M").to_string())
            });
            let rarity = rarity_from_pct(s.global_unlock_percentage);
            entries.push(AchievementEntry {
                id: s.name.clone(),
                name: s.name,
                title: s.display_name.clone(),
                display_name: s.display_name,
                description: s.description,
                icon: s.icon,
                icongray: s.icongray,
                points: s.points,
                xp: s.points,
                global_unlock_percentage: s.global_unlock_percentage,
                rarity,
                hidden: s.hidden,
                unlocked,
                unlock_time,
                unlock_date,
                source: u.map(|x| x.source.clone()),
            });
        }
    }

    let unlocked_count = entries.iter().filter(|e| e.unlocked).count();
    let total = entries.len();
    let completion_percentage = if total > 0 {
        (unlocked_count * 100) / total
    } else {
        0
    };
    let total_points: i64 = entries.iter().filter(|e| e.unlocked).map(|e| e.xp).sum();

    Ok(GameAchievementsResponse {
        success: true,
        app_id,
        game_title: title.to_string(),
        total,
        unlocked_count,
        completion_percentage,
        total_points,
        achievements: entries,
    })
}

async fn fetch_steam_schema(db: &Database, app_id: &str, game_dir: Option<&Path>) -> Vec<CachedSchemaItem> {
    // 1. SQLite cache
    if let Ok(Some(json_str)) = db.with_conn(|c| {
        c.query_row(
            "SELECT schema_json FROM achievements_schema_cache WHERE app_id = ?1",
            params![app_id],
            |r| r.get::<_, String>(0),
        )
        .optional()
        .map_err(Into::into)
    }) {
        if let Ok(list) = serde_json::from_str::<Vec<CachedSchemaItem>>(&json_str) {
            if !list.is_empty() {
                return list;
            }
        }
    }

    // 2. Local steam_settings/achievements.json
    if let Some(dir) = game_dir {
        let local_json = dir.join("steam_settings").join("achievements.json");
        if let Ok(raw) = std::fs::read_to_string(&local_json) {
            if let Ok(serde_json::Value::Array(arr)) = serde_json::from_str::<serde_json::Value>(&raw) {
                let mut list = Vec::new();
                for a in arr {
                    let Some(name) = a.get("name").or_else(|| a.get("id")).and_then(|v| v.as_str()) else {
                        continue;
                    };
                    list.push(CachedSchemaItem {
                        name: name.to_string(),
                        display_name: a.get("displayName").and_then(|v| v.as_str()).unwrap_or(name).to_string(),
                        description: a.get("description").and_then(|v| v.as_str()).unwrap_or("").to_string(),
                        icon: a.get("icon").and_then(|v| v.as_str()).map(|s| format_steam_icon(app_id, s)),
                        icongray: a.get("icongray").and_then(|v| v.as_str()).map(|s| format_steam_icon(app_id, s)),
                        points: a.get("points").and_then(|v| v.as_i64()).unwrap_or(50),
                        global_unlock_percentage: None,
                        hidden: a.get("hidden").and_then(|v| v.as_bool()).unwrap_or(false),
                    });
                }
                if !list.is_empty() {
                    if let Ok(s) = serde_json::to_string(&list) {
                        let _ = db.with_conn(|c| {
                            c.execute(
                                "INSERT OR REPLACE INTO achievements_schema_cache (app_id, schema_json, updated_at) VALUES (?1,?2,?3)",
                                params![app_id, s, Utc::now().timestamp()],
                            )?;
                            Ok(())
                        });
                    }
                    return list;
                }
            }
        }
    }

    // 3. Fetch directly from Steam Community + global unlock percentages
    let Ok(client) = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(8))
        .user_agent("Mozilla/5.0")
        .build()
    else {
        return Vec::new();
    };

    let page_url = format!("https://steamcommunity.com/achievements/{}", app_id);
    let pct_url = format!(
        "https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid={}",
        app_id
    );

    let (page_res, pct_res) = tokio::join!(client.get(&page_url).send(), client.get(&pct_url).send());

    let mut pct_map: HashMap<String, f64> = HashMap::new();
    if let Ok(pr) = pct_res {
        if let Ok(pj) = pr.json::<serde_json::Value>().await {
            if let Some(arr) = pj
                .get("achievementpercentages")
                .and_then(|x| x.get("achievements"))
                .and_then(|x| x.as_array())
            {
                for row in arr {
                    if let (Some(n), Some(p)) = (
                        row.get("name").and_then(|v| v.as_str()),
                        row.get("percent").and_then(|v| v.as_f64()),
                    ) {
                        pct_map.insert(n.to_lowercase(), (p * 10.0).round() / 10.0);
                    }
                }
            }
        }
    }

    if let Ok(pg) = page_res {
        if let Ok(html) = pg.text().await {
            if let Some(json_str) = extract_steam_achievements_json(&html) {
                if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(&json_str) {
                    let mut flat = Vec::new();
                    if let Some(groups) = parsed.get("groups").and_then(|g| g.as_array()) {
                        for grp in groups {
                            if let Some(achs) = grp.get("achievements").and_then(|a| a.as_array()) {
                                for a in achs {
                                    let api_name = a
                                        .get("api_name")
                                        .or_else(|| a.get("name"))
                                        .and_then(|v| v.as_str())
                                        .unwrap_or("");
                                    if api_name.is_empty() {
                                        continue;
                                    }
                                    let icon = a.get("icon_achieved").and_then(|v| v.as_str()).map(|s| {
                                        format!("https://shared.steamstatic.com/community_assets/images/apps/{}/{}", app_id, s)
                                    });
                                    let icongray = a.get("icon_unachieved").and_then(|v| v.as_str()).map(|s| {
                                        format!("https://shared.steamstatic.com/community_assets/images/apps/{}/{}", app_id, s)
                                    });
                                    let pct = pct_map.get(&api_name.to_lowercase()).copied();
                                    flat.push(CachedSchemaItem {
                                        name: api_name.to_string(),
                                        display_name: a.get("name").and_then(|v| v.as_str()).unwrap_or(api_name).to_string(),
                                        description: a.get("description").and_then(|v| v.as_str()).unwrap_or("").to_string(),
                                        icon,
                                        icongray,
                                        points: 50,
                                        global_unlock_percentage: pct,
                                        hidden: a.get("hidden").and_then(|v| v.as_bool()).unwrap_or(false),
                                    });
                                }
                            }
                        }
                    }
                    if !flat.is_empty() {
                        if let Ok(s) = serde_json::to_string(&flat) {
                            let _ = db.with_conn(|c| {
                                c.execute(
                                    "INSERT OR REPLACE INTO achievements_schema_cache (app_id, schema_json, updated_at) VALUES (?1,?2,?3)",
                                    params![app_id, s, Utc::now().timestamp()],
                                )?;
                                Ok(())
                            });
                        }
                        return flat;
                    }
                }
            }
        }
    }

    Vec::new()
}

pub fn scan_unlocked_for_app(app_id: &str, game_dir: Option<&Path>) -> HashMap<String, LocalUnlock> {
    let mut unlocked = HashMap::new();
    let app_data = std::env::var("APPDATA").unwrap_or_default();
    let public_docs = PathBuf::from(std::env::var("PUBLIC").unwrap_or_else(|_| r"C:\Users\Public".into())).join("Documents");
    let prog_data = PathBuf::from(std::env::var("ProgramData").unwrap_or_else(|_| r"C:\ProgramData".into()));

    let mut candidates: Vec<(PathBuf, bool, &'static str)> = vec![
        (public_docs.join("Steam").join("RUNE").join(app_id).join("achievements.ini"), true, "RUNE"),
        (PathBuf::from(&app_data).join("Steam").join("RUNE").join(app_id).join("achievements.ini"), true, "RUNE"),
        (public_docs.join("OnlineFix").join(app_id).join("Stats").join("Achievements.ini"), true, "OnlineFix"),
        (public_docs.join("OnlineFix").join(app_id).join("Achievements.ini"), true, "OnlineFix"),
        (PathBuf::from(&app_data).join("Goldberg SteamEmu Saves").join(app_id).join("achievements.json"), false, "Goldberg"),
        (PathBuf::from(&app_data).join("GSE Saves").join(app_id).join("achievements.json"), false, "GSE"),
        (public_docs.join("Steam").join("CODEX").join(app_id).join("achievements.ini"), true, "CODEX"),
        (PathBuf::from(&app_data).join("Steam").join("CODEX").join(app_id).join("achievements.ini"), true, "CODEX"),
        (PathBuf::from(&app_data).join("EMPRESS").join("remote").join(app_id).join("achievements.ini"), true, "EMPRESS"),
        (PathBuf::from(&app_data).join("SmartSteamEmu").join(app_id).join("achievements.ini"), true, "SmartSteamEmu"),
        (PathBuf::from(&app_data).join("TENOKE").join(app_id).join("achievements.ini"), true, "TENOKE"),
        (PathBuf::from(&app_data).join("FLT").join(app_id).join("achievements.ini"), true, "FLT"),
        (prog_data.join("Steam").join("RLD!").join(app_id).join("achievements.ini"), true, "FLT"),
    ];
    if let Some(gd) = game_dir {
        candidates.push((gd.join("steam_settings").join("achievements.json"), false, "Local steam_settings"));
        candidates.push((gd.join("steam_settings").join("achievements.ini"), true, "Local steam_settings"));
        candidates.push((gd.join("achievements.ini"), true, "Local Game Dir"));
        candidates.push((gd.join("achievements.json"), false, "Local Game Dir"));
    }

    for (path, is_ini, source) in candidates {
        if !path.exists() {
            continue;
        }
        let Ok(text) = decode_text_file(&path) else { continue; };
        let parsed = if is_ini {
            parse_ini_achievements(&text, source)
        } else {
            parse_json_achievements(&text, source)
        };
        for (k, v) in parsed {
            unlocked.entry(k).or_insert(v);
        }
    }
    unlocked
}

fn decode_text_file(path: &Path) -> std::io::Result<String> {
    let bytes = std::fs::read(path)?;
    if bytes.len() >= 2 && bytes[0] == 0xFF && bytes[1] == 0xFE {
        let u16s: Vec<u16> = bytes[2..]
            .chunks_exact(2)
            .map(|c| u16::from_le_bytes([c[0], c[1]]))
            .collect();
        return Ok(String::from_utf16_lossy(&u16s));
    }
    let text = String::from_utf8_lossy(&bytes).to_string();
    Ok(text.trim_start_matches('\u{FEFF}').to_string())
}

fn parse_ini_achievements(content: &str, source: &str) -> HashMap<String, LocalUnlock> {
    let mut map = HashMap::new();
    let ignored = ["steamachievements", "settings", "general", "stats", "state", "user"];
    let mut current_sec: Option<String> = None;
    let mut achieved_map: HashMap<String, (String, bool, Option<i64>)> = HashMap::new();

    for line in content.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with(';') || trimmed.starts_with('#') {
            continue;
        }
        if trimmed.starts_with('[') && trimmed.ends_with(']') {
            current_sec = Some(trimmed[1..trimmed.len() - 1].trim().to_string());
            continue;
        }
        if let Some(sec) = &current_sec {
            let sec_lower = sec.to_lowercase();
            if ignored.contains(&sec_lower.as_str()) {
                continue;
            }
            if let Some((k, v)) = trimmed.split_once('=') {
                let key = k.trim().to_lowercase();
                let val = v.trim();
                let entry = achieved_map
                    .entry(sec_lower)
                    .or_insert_with(|| (sec.clone(), false, None));
                if matches!(key.as_str(), "achieved" | "state" | "unlocked") {
                    if val == "1" || val.eq_ignore_ascii_case("true") || val == "1.0" {
                        entry.1 = true;
                    }
                } else if matches!(key.as_str(), "unlocktime" | "timestamp" | "time") {
                    if let Ok(t) = val.parse::<i64>() {
                        if t > 0 {
                            entry.2 = Some(if t > 1_000_000_000_000 { t / 1000 } else { t });
                        }
                    }
                }
            }
        }
    }

    for (k, (name, achieved, ut)) in achieved_map {
        if achieved {
            map.insert(
                k,
                LocalUnlock {
                    name,
                    unlock_time: ut,
                    source: source.to_string(),
                },
            );
        }
    }
    map
}

fn parse_json_achievements(content: &str, source: &str) -> HashMap<String, LocalUnlock> {
    let mut map = HashMap::new();
    let Ok(val) = serde_json::from_str::<serde_json::Value>(content) else {
        return map;
    };
    let is_true = |v: Option<&serde_json::Value>| -> bool {
        v.and_then(|x| x.as_bool()).unwrap_or(false) || v.and_then(|x| x.as_i64()) == Some(1)
    };
    if let Some(arr) = val.as_array() {
        for it in arr {
            let Some(name) = it.get("name").or_else(|| it.get("id")).and_then(|v| v.as_str()) else {
                continue;
            };
            if is_true(it.get("achieved")) || is_true(it.get("earned")) || is_true(it.get("unlocked")) {
                let ut = it
                    .get("unlockTime")
                    .or_else(|| it.get("earned_time"))
                    .or_else(|| it.get("timestamp"))
                    .and_then(|v| v.as_i64())
                    .map(|t| if t > 1_000_000_000_000 { t / 1000 } else { t });
                map.insert(
                    name.to_lowercase(),
                    LocalUnlock {
                        name: name.to_string(),
                        unlock_time: ut,
                        source: source.to_string(),
                    },
                );
            }
        }
    } else if let Some(obj) = val.as_object() {
        for (name, v) in obj {
            if is_true(v.get("earned")) || is_true(v.get("achieved")) || is_true(v.get("unlocked")) {
                let ut = v
                    .get("earned_time")
                    .or_else(|| v.get("unlockTime"))
                    .or_else(|| v.get("timestamp"))
                    .and_then(|x| x.as_i64())
                    .map(|t| if t > 1_000_000_000_000 { t / 1000 } else { t });
                map.insert(
                    name.to_lowercase(),
                    LocalUnlock {
                        name: name.to_string(),
                        unlock_time: ut,
                        source: source.to_string(),
                    },
                );
            }
        }
    }
    map
}

fn extract_steam_achievements_json(html: &str) -> Option<String> {
    let (start_idx, escaped) = if let Some(grp) = html.find("\\\"groups\\\":[{") {
        (html[..grp].rfind("{\\\"appid\\\":")?, true)
    } else if let Some(grp) = html.find("\"groups\":[{") {
        (html[..grp].rfind("{\"appid\":")?, false)
    } else {
        return None;
    };
    let raw = &html[start_idx..];
    let unesc = if escaped {
        raw.replace("\\\"", "\"").replace("\\\\", "\\")
    } else {
        raw.to_string()
    };
    let mut depth = 0i32;
    let mut in_str = false;
    let mut esc = false;
    for (idx, ch) in unesc.char_indices() {
        if esc {
            esc = false;
            continue;
        }
        if ch == '\\' {
            esc = true;
            continue;
        }
        if ch == '"' {
            in_str = !in_str;
            continue;
        }
        if !in_str {
            if ch == '{' {
                depth += 1;
            } else if ch == '}' {
                depth -= 1;
                if depth == 0 {
                    return Some(unesc[..=idx].to_string());
                }
            }
        }
    }
    None
}

fn format_steam_icon(app_id: &str, icon: &str) -> String {
    if icon.starts_with("http://") || icon.starts_with("https://") {
        return icon.to_string();
    }
    let fname = Path::new(icon)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or(icon);
    format!("https://shared.steamstatic.com/community_assets/images/apps/{}/{}", app_id, fname)
}

fn rarity_from_pct(pct: Option<f64>) -> String {
    match pct {
        Some(p) if p < 10.0 => "lendario".to_string(),
        Some(p) if p < 25.0 => "muito-raro".to_string(),
        Some(p) if p < 50.0 => "raro".to_string(),
        Some(p) if p < 75.0 => "incomum".to_string(),
        _ => "comum".to_string(),
    }
}

fn clean_search_title(t: &str) -> String {
    t.to_lowercase()
        .replace(|c: char| !c.is_alphanumeric() && c != ' ', " ")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

fn extract_sequel_markers(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    for raw_tok in text.to_lowercase().split(|c: char| !c.is_alphanumeric()) {
        if raw_tok.is_empty() {
            continue;
        }
        if let Ok(n) = raw_tok.parse::<u32>() {
            if n > 1 && n < 50 {
                out.push(n.to_string());
            }
        } else {
            let mapped = match raw_tok {
                "ii" => Some("2"),
                "iii" => Some("3"),
                "iv" => Some("4"),
                "v" => Some("5"),
                "vi" => Some("6"),
                "vii" => Some("7"),
                "viii" => Some("8"),
                "ix" => Some("9"),
                "x" => Some("10"),
                _ => None,
            };
            if let Some(m) = mapped {
                out.push(m.to_string());
            }
        }
    }
    out
}

fn score_steam_candidate(candidate_name: &str, reference_title: &str) -> f64 {
    let cand_m = extract_sequel_markers(candidate_name);
    let ref_m = extract_sequel_markers(reference_title);
    if !ref_m.is_empty() {
        if cand_m.is_empty() || !ref_m.iter().all(|m| cand_m.contains(m)) {
            return -1.0;
        }
    } else if !cand_m.is_empty() {
        return -1.0;
    }

    let tokens = |s: &str| -> Vec<String> {
        s.to_lowercase()
            .split(|c: char| !c.is_alphanumeric())
            .filter(|w| {
                !w.is_empty()
                    && (w.len() >= 2 || w.chars().all(|c| c.is_ascii_digit()))
                    && !matches!(*w, "the" | "and" | "of" | "game" | "edition" | "remastered")
            })
            .map(String::from)
            .collect()
    };

    let ct = tokens(candidate_name);
    let rt = tokens(reference_title);
    if rt.is_empty() {
        return -1.0;
    }
    let overlap = rt.iter().filter(|r| ct.contains(r)).count();
    let min_req = if rt.len() <= 2 { rt.len() } else { (rt.len() * 3).div_ceil(4) };
    if overlap < min_req {
        return -1.0;
    }
    let exact = if ct == rt { 20.0 } else { 0.0 };
    exact + (overlap as f64 * 4.0) - (ct.len() as f64 - rt.len() as f64).abs() * 1.2
}

pub fn get_achievements_summary(db: &Database) -> AppResult<serde_json::Value> {
    let app_data = std::env::var("APPDATA").unwrap_or_default();
    let public_docs = PathBuf::from(std::env::var("PUBLIC").unwrap_or_else(|_| r"C:\Users\Public".into())).join("Documents");

    let detected_emus = vec![
        serde_json::json!({ "id": "RUNE", "name": "RUNE", "detected": public_docs.join("Steam").join("RUNE").exists() }),
        serde_json::json!({ "id": "OnlineFix", "name": "OnlineFix", "detected": public_docs.join("OnlineFix").exists() }),
        serde_json::json!({ "id": "GSE", "name": "Goldberg / GSE Saves", "detected": PathBuf::from(&app_data).join("GSE Saves").exists() || PathBuf::from(&app_data).join("Goldberg SteamEmu Saves").exists() }),
        serde_json::json!({ "id": "CODEX", "name": "CODEX / FLT", "detected": public_docs.join("Steam").join("CODEX").exists() || PathBuf::from(&app_data).join("FLT").exists() }),
    ];

    let mut total_unlocked = 0usize;
    let mut games_out = Vec::new();
    let mut seen_apps = HashSet::new();

    for (root, is_ini, source) in [
        (public_docs.join("Steam").join("RUNE"), true, "RUNE"),
        (public_docs.join("OnlineFix"), true, "OnlineFix"),
        (PathBuf::from(&app_data).join("GSE Saves"), false, "GSE"),
        (PathBuf::from(&app_data).join("Goldberg SteamEmu Saves"), false, "Goldberg"),
        (public_docs.join("Steam").join("CODEX"), true, "CODEX"),
    ] {
        let Ok(entries) = std::fs::read_dir(&root) else { continue; };
        for ent in entries.flatten() {
            let p = ent.path();
            if !p.is_dir() {
                continue;
            }
            let app_id = p.file_name().and_then(|n| n.to_str()).unwrap_or("").to_string();
            if !app_id.chars().all(|c| c.is_ascii_digit()) || app_id.is_empty() {
                continue;
            }
            if !seen_apps.insert(app_id.clone()) {
                continue;
            }
            let unlocks = scan_unlocked_for_app(&app_id, None);
            if unlocks.is_empty() {
                continue;
            }
            let _ = is_ini;
            let count = unlocks.len();
            total_unlocked += count;
            let title = db
                .with_conn(|c| {
                    c.query_row(
                        "SELECT title_key FROM steam_appids_cache WHERE app_id = ?1 LIMIT 1",
                        params![app_id],
                        |r| r.get::<_, String>(0),
                    )
                    .optional()
                    .map_err(Into::into)
                })
                .ok()
                .flatten()
                .unwrap_or_else(|| format!("Steam AppID {}", app_id));
            games_out.push(serde_json::json!({
                "appId": app_id,
                "title": title,
                "unlockedCount": count,
                "totalCount": count,
                "completionPercentage": 0,
                "source": source
            }));
        }
    }

    Ok(serde_json::json!({
        "success": true,
        "totalUnlocked": total_unlocked,
        "totalGameAchievementsUnlocked": total_unlocked,
        "totalPoints": total_unlocked * 50,
        "gamesCount": games_out.len(),
        "games": games_out,
        "achievements": [],
        "detectedEmulators": detected_emus
    }))
}
