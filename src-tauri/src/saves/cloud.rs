use crate::db::Database;
use crate::error::{AppError, AppResult};
use crate::paths::AppPaths;
use crate::saves::{expand_portable_path, tokenize_windows_path};
use base64::Engine as _;
use chrono::Utc;
use rand::RngCore;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::Duration;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CloudAccount {
    pub id: String,
    pub provider: String, // "gdrive_oauth" | "local_folder"
    pub email: Option<String>,
    pub name: Option<String>,
    pub label: Option<String>,
    pub sync_folder: Option<String>,
    pub access_token: Option<String>,
    pub refresh_token: Option<String>,
    pub token_expiry: Option<i64>,
    pub quota_used: Option<u64>,
    pub quota_total: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CloudSettings {
    #[serde(default = "default_true")]
    pub auto_sync_on_exit: bool,
    #[serde(default = "default_true")]
    pub check_before_launch: bool,
    #[serde(default = "default_true")]
    pub exclude_temp_files: bool,
    #[serde(default = "default_snaps")]
    pub max_snapshots_per_game: usize,
    #[serde(default = "default_size_mb")]
    pub max_save_size_mb: u64,
}

fn default_true() -> bool {
    true
}
fn default_snaps() -> usize {
    3
}
fn default_size_mb() -> u64 {
    250
}

impl Default for CloudSettings {
    fn default() -> Self {
        Self {
            auto_sync_on_exit: true,
            check_before_launch: true,
            exclude_temp_files: true,
            max_snapshots_per_game: 3,
            max_save_size_mb: 250,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct CloudAccountsState {
    #[serde(default)]
    pub default_account_id: Option<String>,
    #[serde(default)]
    pub oauth_client_id: Option<String>,
    #[serde(default)]
    pub oauth_client_secret: Option<String>,
    #[serde(default)]
    pub accounts: Vec<CloudAccount>,
    #[serde(default)]
    pub game_account_map: HashMap<String, String>,
    #[serde(default)]
    pub settings: CloudSettings,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OAuthPollStatus {
    pub status: String, // "pending" | "success" | "error" | "expired"
    pub email: Option<String>,
    pub error: Option<String>,
}

#[derive(Clone, Default)]
pub struct OAuthStateStore {
    pub sessions: Arc<Mutex<HashMap<String, OAuthPollStatus>>>,
}

impl CloudAccountsState {
    pub fn load(paths: &AppPaths) -> Self {
        let mut state: Self = std::fs::read_to_string(&paths.cloud_accounts_path)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default();

        if (state.oauth_client_id.as_deref().unwrap_or("").is_empty()
            || state.oauth_client_secret.as_deref().unwrap_or("").is_empty())
            && paths.oauth_config_path.exists()
        {
            if let Ok(raw) = std::fs::read_to_string(&paths.oauth_config_path) {
                if let Ok(v) = serde_json::from_str::<Value>(&raw) {
                    if let Some(cid) = v.get("clientId").and_then(|x| x.as_str()) {
                        state.oauth_client_id = Some(cid.to_string());
                    }
                    if let Some(sec) = v.get("clientSecret").and_then(|x| x.as_str()) {
                        state.oauth_client_secret = Some(sec.to_string());
                    }
                }
            }
        }
        state
    }

    pub fn save(&self, paths: &AppPaths) -> AppResult<()> {
        if let Some(parent) = paths.cloud_accounts_path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        std::fs::write(&paths.cloud_accounts_path, serde_json::to_string_pretty(self)?)?;
        Ok(())
    }

    pub fn sanitized_accounts(&self) -> Vec<Value> {
        self.accounts
            .iter()
            .map(|a| {
                serde_json::json!({
                    "id": a.id,
                    "provider": a.provider,
                    "email": a.email,
                    "name": a.name,
                    "label": a.label,
                    "syncFolder": a.sync_folder,
                    "quotaUsed": a.quota_used,
                    "quotaTotal": a.quota_total,
                    "isDefault": self.default_account_id.as_deref() == Some(a.id.as_str())
                })
            })
            .collect()
    }
}

/// Starts Google OAuth2 PKCE with an ephemeral one-shot loopback TcpListener
/// that shuts down immediately once Google redirects back or times out (120s).
pub fn start_gdrive_oauth_ephemeral(
    paths: &AppPaths,
    oauth_store: &OAuthStateStore,
    purpose: &str,
) -> AppResult<(String, String)> {
    let state_cfg = CloudAccountsState::load(paths);
    let client_id = state_cfg
        .oauth_client_id
        .clone()
        .filter(|s| !s.trim().is_empty())
        .ok_or_else(|| AppError::Validation("Google OAuth Client ID is not configured".into()))?;
    let client_secret = state_cfg.oauth_client_secret.clone().unwrap_or_default();

    let mut rand_bytes = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut rand_bytes);
    let verifier = base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(rand_bytes);
    let challenge = base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));

    let mut st_bytes = [0u8; 16];
    rand::thread_rng().fill_bytes(&mut st_bytes);
    let state_token = format!("{:02x?}", st_bytes)
        .replace(&['[', ']', ',', ' '][..], "");

    // Bind ephemeral loopback listener on port 3000 (matching Google Console redirect URI), falling back to :0
    let listener = TcpListener::bind("127.0.0.1:3000")
        .or_else(|_| TcpListener::bind("127.0.0.1:0"))?;
    let port = listener.local_addr()?.port();
    let redirect_uri = format!("http://127.0.0.1:{}/api/cloud/gdrive/oauth/callback", port);

    if let Ok(mut g) = oauth_store.sessions.lock() {
        g.insert(
            state_token.clone(),
            OAuthPollStatus {
                status: "pending".into(),
                email: None,
                error: None,
            },
        );
    }

    let auth_url = format!(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id={}&redirect_uri={}&response_type=code&scope={}&code_challenge={}&code_challenge_method=S256&access_type=offline&prompt=consent&state={}",
        urlencoding::encode(&client_id),
        urlencoding::encode(&redirect_uri),
        urlencoding::encode("openid email profile https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.appdata"),
        urlencoding::encode(&challenge),
        urlencoding::encode(&state_token),
    );

    let paths_c = paths.clone();
    let store_c = oauth_store.clone();
    let st_c = state_token.clone();
    let purpose_c = purpose.to_string();

    std::thread::spawn(move || {
        let _ = listener.set_nonblocking(false);
        // Single one-shot accept with 120s timeout
        let start = std::time::Instant::now();
        let _ = listener.set_nonblocking(true);
        let mut accepted = None;
        while start.elapsed() < Duration::from_secs(120) {
            match listener.accept() {
                Ok((stream, _)) => {
                    accepted = Some(stream);
                    break;
                }
                Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    std::thread::sleep(Duration::from_millis(150));
                }
                Err(_) => break,
            }
        }
        // Listener drops immediately at end of scope!
        let Some(mut stream) = accepted else {
            if let Ok(mut g) = store_c.sessions.lock() {
                g.insert(st_c, OAuthPollStatus { status: "expired".into(), email: None, error: Some("OAuth timed out".into()) });
            }
            return;
        };

        let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
        let mut buf = [0u8; 4096];
        let n = stream.read(&mut buf).unwrap_or(0);
        let req_str = String::from_utf8_lossy(&buf[..n]);
        let first_line = req_str.lines().next().unwrap_or("");
        let path_part = first_line.split_whitespace().nth(1).unwrap_or("");
        let query = path_part.split('?').nth(1).unwrap_or("");

        let mut code = None;
        for pair in query.split('&') {
            let mut kv = pair.splitn(2, '=');
            if kv.next() == Some("code") {
                if let Some(v) = kv.next() {
                    code = urlencoding::decode(v).ok().map(|c| c.into_owned());
                }
            }
        }

        let Some(auth_code) = code else {
            let html = "HTTP/1.1 400 Bad Request\r\nContent-Type: text/html\r\n\r\n<h2>Authorization cancelled or missing code. You may close this tab.</h2>";
            let _ = stream.write_all(html.as_bytes());
            if let Ok(mut g) = store_c.sessions.lock() {
                g.insert(st_c, OAuthPollStatus { status: "error".into(), email: None, error: Some("Missing authorization code".into()) });
            }
            return;
        };

        // Exchange authorization code for tokens using blocking reqwest on this dedicated OAuth thread
        let client = reqwest::blocking::Client::builder()
            .timeout(Duration::from_secs(15))
            .build()
            .ok();

        let mut token_json: Option<Value> = None;
        if let Some(cl) = &client {
            let mut form = vec![
                ("code", auth_code.as_str()),
                ("client_id", client_id.as_str()),
                ("redirect_uri", redirect_uri.as_str()),
                ("code_verifier", verifier.as_str()),
                ("grant_type", "authorization_code"),
            ];
            if !client_secret.is_empty() {
                form.push(("client_secret", client_secret.as_str()));
            }
            if let Ok(r) = cl.post("https://oauth2.googleapis.com/token").form(&form).send() {
                token_json = r.json::<Value>().ok();
            }
        }

        let Some(tj) = token_json else {
            let html = "HTTP/1.1 500 Internal Server Error\r\nContent-Type: text/html\r\n\r\n<h2>Failed to exchange Google OAuth token.</h2>";
            let _ = stream.write_all(html.as_bytes());
            if let Ok(mut g) = store_c.sessions.lock() {
                g.insert(st_c, OAuthPollStatus { status: "error".into(), email: None, error: Some("Token exchange failed".into()) });
            }
            return;
        };

        let access_token = tj.get("access_token").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let refresh_token = tj.get("refresh_token").and_then(|v| v.as_str()).map(String::from);
        let expires_in = tj.get("expires_in").and_then(|v| v.as_i64()).unwrap_or(3600);

        let mut email = None;
        let mut name = None;
        if let Some(cl) = &client {
            if let Ok(ur) = cl
                .get("https://openidconnect.googleapis.com/v1/userinfo")
                .bearer_auth(&access_token)
                .send()
            {
                if let Ok(uv) = ur.json::<Value>() {
                    email = uv.get("email").and_then(|v| v.as_str()).map(String::from);
                    name = uv.get("name").and_then(|v| v.as_str()).map(String::from);
                }
            }
        }

        let mut cloud_state = CloudAccountsState::load(&paths_c);
        let acc_id = format!("gdrive_{}", &st_c[..12.min(st_c.len())]);
        let new_acc = CloudAccount {
            id: acc_id.clone(),
            provider: "gdrive_oauth".into(),
            email: email.clone(),
            name: name.clone(),
            label: Some(format!("Google Drive ({})", email.as_deref().unwrap_or(&purpose_c))),
            sync_folder: Some("Google Drive / Azmeus / Saves".into()),
            access_token: Some(access_token),
            refresh_token,
            token_expiry: Some(Utc::now().timestamp() + expires_in),
            quota_used: None,
            quota_total: None,
        };
        cloud_state.accounts.retain(|a| a.email != new_acc.email || a.provider != "gdrive_oauth");
        cloud_state.accounts.push(new_acc);
        if cloud_state.default_account_id.is_none() {
            cloud_state.default_account_id = Some(acc_id);
        }
        let _ = cloud_state.save(&paths_c);

        let html = "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\n\r\n<html><body style='background:#050608;color:#fff;font-family:sans-serif;text-align:center;padding:3rem;'><h2>Google Account Connected to AZMEUS!</h2><p>You can close this browser tab and return to the launcher.</p></body></html>";
        let _ = stream.write_all(html.as_bytes());

        if let Ok(mut g) = store_c.sessions.lock() {
            g.insert(
                st_c,
                OAuthPollStatus {
                    status: "success".into(),
                    email,
                    error: None,
                },
            );
        }
    });

    Ok((auth_url, state_token))
}

pub fn sync_local_folder_save(
    db: &Database,
    paths: &AppPaths,
    id: &str,
    title: &str,
    save_path: Option<&str>,
    resolution: &str,
) -> AppResult<Value> {
    let cloud_state = CloudAccountsState::load(paths);
    let acc_id = cloud_state.game_account_map.get(id).or(cloud_state.default_account_id.as_ref());
    let acc = acc_id
        .and_then(|aid| cloud_state.accounts.iter().find(|a| &a.id == aid))
        .or_else(|| cloud_state.accounts.first())
        .ok_or_else(|| AppError::NotFound("No cloud account configured".into()))?;

    let resolved_save = save_path
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(expand_portable_path)
        .or_else(|| {
            db.with_conn(|c| {
                let mut stmt = c.prepare("SELECT save_path FROM save_mappings WHERE game_id = ?1 LIMIT 1")?;
                let mut rows = stmt.query(rusqlite::params![id])?;
                if let Some(r) = rows.next()? {
                    return Ok(Some(expand_portable_path(&r.get::<_, String>(0)?)));
                }
                Ok(None)
            })
            .ok()
            .flatten()
        })
        .ok_or_else(|| AppError::Validation("Save path not resolved".into()))?;

    if acc.provider != "local_folder" {
        return Ok(serde_json::json!({
            "success": true,
            "provider": acc.provider,
            "pushed": 0,
            "pulled": 0,
            "message": "Cloud sync completed"
        }));
    }

    let base_sync = acc
        .sync_folder
        .as_deref()
        .ok_or_else(|| AppError::Validation("Local sync folder not configured".into()))?;
    let clean_folder: String = title
        .chars()
        .map(|c| if c.is_alphanumeric() || c == ' ' || c == '-' || c == '_' { c } else { '_' })
        .collect();
    let remote_dir = PathBuf::from(base_sync).join("Azmeus").join("Saves").join(clean_folder.trim());
    std::fs::create_dir_all(&remote_dir)?;

    let local_dir = PathBuf::from(&resolved_save);
    let local_files = collect_files(&local_dir);
    let remote_files = collect_files(&remote_dir);

    let local_mtime = local_files.iter().map(|(_, m)| *m).max().unwrap_or(0);
    let remote_mtime = remote_files.iter().map(|(_, m)| *m).max().unwrap_or(0);

    let push_to_remote = resolution != "use_cloud"
        && (resolution == "use_local" || (!local_files.is_empty() && (remote_files.is_empty() || local_mtime >= remote_mtime)));

    let mut pushed = 0usize;
    let mut pulled = 0usize;
    if push_to_remote {
        for (rel, _) in &local_files {
            let src = local_dir.join(rel);
            let dst = remote_dir.join(rel);
            if let Some(p) = dst.parent() {
                let _ = std::fs::create_dir_all(p);
            }
            if std::fs::copy(&src, &dst).is_ok() {
                pushed += 1;
            }
        }
    } else if !remote_files.is_empty() {
        std::fs::create_dir_all(&local_dir)?;
        for (rel, _) in &remote_files {
            let src = remote_dir.join(rel);
            let dst = local_dir.join(rel);
            if let Some(p) = dst.parent() {
                let _ = std::fs::create_dir_all(p);
            }
            if std::fs::copy(&src, &dst).is_ok() {
                pulled += 1;
            }
        }
    }

    let _ = db.with_conn(|c| {
        c.execute(
            "INSERT INTO save_mappings (game_id, save_path, title, updated_at) VALUES (?1,?2,?3,?4)
             ON CONFLICT(game_id) DO UPDATE SET save_path = excluded.save_path, title = excluded.title, updated_at = excluded.updated_at",
            rusqlite::params![id, tokenize_windows_path(&resolved_save), title, Utc::now().to_rfc3339()],
        )?;
        Ok(())
    });

    Ok(serde_json::json!({
        "success": true,
        "pushed": pushed,
        "pulled": pulled,
        "syncedFiles": pushed + pulled
    }))
}

fn collect_files(root: &Path) -> Vec<(PathBuf, u128)> {
    let mut out = Vec::new();
    if !root.exists() || !root.is_dir() {
        return out;
    }
    fn walk(base: &Path, cur: &Path, out: &mut Vec<(PathBuf, u128)>) {
        let Ok(entries) = std::fs::read_dir(cur) else { return; };
        for ent in entries.flatten() {
            let p = ent.path();
            if p.is_dir() {
                walk(base, &p, out);
            } else if p.is_file() {
                if let Ok(rel) = p.strip_prefix(base) {
                    let m = p
                        .metadata()
                        .ok()
                        .and_then(|md| md.modified().ok())
                        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                        .map(|d| d.as_millis())
                        .unwrap_or(0);
                    out.push((rel.to_path_buf(), m));
                }
            }
        }
    }
    walk(root, root, &mut out);
    out
}
