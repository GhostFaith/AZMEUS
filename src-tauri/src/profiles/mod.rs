use crate::db::Database;
use crate::error::{AppError, AppResult};
use chrono::Utc;
use hmac::Hmac;
use pbkdf2::pbkdf2;
use rand::RngCore;
use rusqlite::{OptionalExtension, params};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::Sha256;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileRecord {
    pub id: String,
    pub name: String,
    pub avatar: Option<String>,
    pub avatar_url: Option<String>,
    pub created_at: Option<String>,
    pub level: i64,
    pub xp: i64,
    pub total_playtime_seconds: i64,
    pub games_played_count: i64,
    pub favorites: Vec<String>,
    pub achievements: Vec<String>,
    pub game_achievements: Value,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicAccount {
    pub id: String,
    pub username: String,
    pub name: String,
    pub email: String,
    pub avatar: String,
    pub profile_id: String,
    pub provider: String,
    pub is_google: bool,
    pub cloud_account_id: Option<String>,
    pub use_for_saves: bool,
    pub created_at: Option<String>,
}

pub fn ensure_default_profile_and_account(db: &Database) -> AppResult<()> {
    let count: i64 = db.with_conn(|c| {
        c.query_row("SELECT COUNT(*) FROM profiles", [], |r| r.get(0))
            .map_err(Into::into)
    })?;
    if count == 0 {
        let now = Utc::now().to_rfc3339();
        db.with_conn(|c| {
            c.execute(
                "INSERT INTO profiles (id, name, avatar, created_at, level, xp) VALUES ('prof_default', 'Player', 'icons/icon.png', ?1, 1, 0)",
                params![now],
            )?;
            c.execute(
                "INSERT INTO accounts (id, username, email, avatar, profile_id, provider, created_at)
                 VALUES ('acc_default', 'Player', 'player@azmeus.local', 'icons/icon.png', 'prof_default', 'local', ?1)",
                params![now],
            )?;
            c.execute(
                "INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('active_profile_id', 'prof_default')",
                [],
            )?;
            c.execute(
                "INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('active_account_id', 'acc_default')",
                [],
            )?;
            Ok(())
        })?;
    }
    Ok(())
}

pub fn get_profiles(db: &Database) -> AppResult<(String, Vec<ProfileRecord>)> {
    ensure_default_profile_and_account(db)?;
    let active_id = db
        .get_metadata("active_profile_id")?
        .unwrap_or_else(|| "prof_default".into());
    let list = db.with_conn(|c| {
        let mut stmt = c.prepare(
            "SELECT id, name, avatar, avatar_url, created_at, level, xp, total_playtime_seconds,
                    games_played_count, favorites_json, achievements_json, game_achievements_json
             FROM profiles",
        )?;
        let rows = stmt.query_map([], |r| {
            let fav_s: String = r.get(9)?;
            let ach_s: String = r.get(10)?;
            let gach_s: String = r.get(11)?;
            Ok(ProfileRecord {
                id: r.get(0)?,
                name: r.get(1)?,
                avatar: r.get(2)?,
                avatar_url: r.get(3)?,
                created_at: r.get(4)?,
                level: r.get(5)?,
                xp: r.get(6)?,
                total_playtime_seconds: r.get(7)?,
                games_played_count: r.get(8)?,
                favorites: serde_json::from_str(&fav_s).unwrap_or_default(),
                achievements: serde_json::from_str(&ach_s).unwrap_or_default(),
                game_achievements: serde_json::from_str(&gach_s).unwrap_or(Value::Object(Default::default())),
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    })?;
    Ok((active_id, list))
}

pub fn get_active_account_and_profile(db: &Database) -> AppResult<(Option<PublicAccount>, Option<ProfileRecord>)> {
    let (active_prof_id, profiles) = get_profiles(db)?;
    let active_acc_id = db
        .get_metadata("active_account_id")?
        .unwrap_or_else(|| "acc_default".into());

    let account = db.with_conn(|c| {
        c.query_row(
            "SELECT id, username, email, avatar, profile_id, provider, cloud_account_id, use_for_saves, created_at
             FROM accounts WHERE id = ?1 LIMIT 1",
            params![active_acc_id],
            |r| {
                let provider: String = r.get(5)?;
                let uname: String = r.get(1)?;
                Ok(PublicAccount {
                    id: r.get(0)?,
                    username: uname.clone(),
                    name: uname,
                    email: r.get(2)?,
                    avatar: r.get::<_, Option<String>>(3)?.unwrap_or_else(|| "icons/icon.png".into()),
                    profile_id: r.get(4)?,
                    is_google: provider == "google",
                    provider,
                    cloud_account_id: r.get(6)?,
                    use_for_saves: r.get::<_, i64>(7)? != 0,
                    created_at: r.get(8)?,
                })
            },
        )
        .optional()
        .map_err(Into::into)
    })?;

    let prof_id = account
        .as_ref()
        .map(|a| a.profile_id.clone())
        .unwrap_or(active_prof_id);
    let profile = profiles.into_iter().find(|p| p.id == prof_id);
    Ok((account, profile))
}

pub fn register_local_account(
    db: &Database,
    username: &str,
    email: &str,
    password: &str,
) -> AppResult<(PublicAccount, ProfileRecord)> {
    let uname = username.trim();
    let mail = email.trim().to_lowercase();
    if uname.is_empty() || !mail.contains('@') || password.len() < 4 {
        return Err(AppError::Validation("Invalid username, email, or password (min 4 chars)".into()));
    }

    let exists: bool = db.with_conn(|c| {
        let cnt: i64 = c.query_row(
            "SELECT COUNT(*) FROM accounts WHERE LOWER(email) = ?1",
            params![mail],
            |r| r.get(0),
        )?;
        Ok(cnt > 0)
    })?;
    if exists {
        return Err(AppError::Conflict("An account with this email already exists".into()));
    }

    let mut salt_bytes = [0u8; 16];
    rand::thread_rng().fill_bytes(&mut salt_bytes);
    let salt_hex: String = salt_bytes.iter().map(|b| format!("{:02x}", b)).collect();
    let hash_hex = hash_password_pbkdf2(password, &salt_hex);

    let now = Utc::now().to_rfc3339();
    let ts = Utc::now().timestamp_millis();
    let acc_id = format!("acc_{}", ts);
    let prof_id = format!("prof_{}", ts);

    db.with_conn(|c| {
        c.execute(
            "INSERT INTO profiles (id, name, avatar, created_at, level, xp) VALUES (?1,?2,'icons/icon.png',?3,1,0)",
            params![prof_id, uname, now],
        )?;
        c.execute(
            "INSERT INTO accounts (id, username, email, password_salt, password_hash, avatar, profile_id, provider, use_for_saves, created_at)
             VALUES (?1,?2,?3,?4,?5,'icons/icon.png',?6,'local',1,?7)",
            params![acc_id, uname, mail, salt_hex, hash_hex, prof_id, now],
        )?;
        Ok(())
    })?;

    db.set_metadata("active_account_id", &acc_id)?;
    db.set_metadata("active_profile_id", &prof_id)?;

    let (acc, prof) = get_active_account_and_profile(db)?;
    Ok((
        acc.ok_or_else(|| AppError::Internal("Account creation failed".into()))?,
        prof.ok_or_else(|| AppError::Internal("Profile creation failed".into()))?,
    ))
}

fn hash_password_pbkdf2(password: &str, salt: &str) -> String {
    let mut dk = [0u8; 32];
    let _ = pbkdf2::<Hmac<Sha256>>(password.as_bytes(), salt.as_bytes(), 100_000, &mut dk);
    dk.iter().map(|b| format!("{:02x}", b)).collect()
}

pub fn create_profile(db: &Database, name: &str, avatar: Option<&str>) -> AppResult<ProfileRecord> {
    let clean = name.trim();
    if clean.is_empty() {
        return Err(AppError::Validation("Profile name required".into()));
    }
    let id = format!("prof_{}", Utc::now().timestamp_millis());
    let now = Utc::now().to_rfc3339();
    let av = avatar.unwrap_or("icons/icon.png");
    db.with_conn(|c| {
        c.execute(
            "INSERT INTO profiles (id, name, avatar, created_at, level, xp) VALUES (?1,?2,?3,?4,1,0)",
            params![id, clean, av, now],
        )?;
        Ok(())
    })?;
    db.set_metadata("active_profile_id", &id)?;
    let (_, all) = get_profiles(db)?;
    all.into_iter()
        .find(|p| p.id == id)
        .ok_or_else(|| AppError::Internal("Failed to read created profile".into()))
}

pub fn set_active_profile(db: &Database, profile_id: &str) -> AppResult<ProfileRecord> {
    let (_, all) = get_profiles(db)?;
    let found = all
        .into_iter()
        .find(|p| p.id == profile_id)
        .ok_or_else(|| AppError::NotFound(format!("Profile {} not found", profile_id)))?;
    db.set_metadata("active_profile_id", profile_id)?;
    Ok(found)
}

pub fn update_profile(
    db: &Database,
    profile_id: &str,
    name: Option<&str>,
    avatar: Option<&str>,
    level: Option<i64>,
    xp: Option<i64>,
) -> AppResult<ProfileRecord> {
    let (_, all) = get_profiles(db)?;
    let existing = all
        .into_iter()
        .find(|p| p.id == profile_id)
        .ok_or_else(|| AppError::NotFound(format!("Profile {} not found", profile_id)))?;

    let new_name = name.map(|s| s.trim().to_string()).filter(|s| !s.is_empty()).unwrap_or(existing.name);
    let new_avatar = avatar.map(|s| s.to_string()).or(existing.avatar).unwrap_or_else(|| "icons/icon.png".into());
    let new_level = level.unwrap_or(existing.level);
    let new_xp = xp.unwrap_or(existing.xp);

    db.with_conn(|c| {
        c.execute(
            "UPDATE profiles SET name=?1, avatar=?2, level=?3, xp=?4 WHERE id=?5",
            params![new_name, new_avatar, new_level, new_xp, profile_id],
        )?;
        Ok(())
    })?;

    let (_, updated) = get_profiles(db)?;
    updated
        .into_iter()
        .find(|p| p.id == profile_id)
        .ok_or_else(|| AppError::Internal("Failed to read updated profile".into()))
}

pub fn delete_profile(db: &Database, profile_id: &str) -> AppResult<()> {
    let (_, all) = get_profiles(db)?;
    if all.len() <= 1 {
        return Err(AppError::Validation("Cannot delete the last remaining profile".into()));
    }
    db.with_conn(|c| {
        c.execute("DELETE FROM profiles WHERE id=?1", params![profile_id])?;
        Ok(())
    })?;
    if db.get_metadata("active_profile_id")?.as_deref() == Some(profile_id) {
        if let Some(first) = all.into_iter().find(|p| p.id != profile_id) {
            db.set_metadata("active_profile_id", &first.id)?;
        }
    }
    Ok(())
}

pub fn login_local_account(
    db: &Database,
    email_or_username: &str,
    password: &str,
) -> AppResult<(PublicAccount, Option<ProfileRecord>)> {
    let key = email_or_username.trim().to_lowercase();
    let row: Option<(String, String, String, String, String, String, String, String, i64, String)> = db.with_conn(|c| {
        let mut stmt = c.prepare(
            "SELECT id, username, email, password_salt, password_hash, avatar, profile_id, provider, use_for_saves, created_at
             FROM accounts WHERE LOWER(email)=?1 OR LOWER(username)=?1 LIMIT 1",
        )?;
        let mut rows = stmt.query(params![key])?;
        if let Some(r) = rows.next()? {
            Ok(Some((
                r.get(0)?,
                r.get(1)?,
                r.get(2)?,
                r.get(3)?,
                r.get(4)?,
                r.get(5)?,
                r.get(6)?,
                r.get(7)?,
                r.get(8)?,
                r.get(9)?,
            )))
        } else {
            Ok(None)
        }
    })?;

    let (id, _u, _e, salt, hash, _av, prof_id, _prov, _ufs, _ca) =
        row.ok_or_else(|| AppError::NotFound("Account not found".into()))?;
    let computed = hash_password_pbkdf2(password, &salt);
    if computed != hash {
        return Err(AppError::Validation("Invalid credentials".into()));
    }

    db.set_metadata("active_account_id", &id)?;
    db.set_metadata("active_profile_id", &prof_id)?;
    let (acc, prof) = get_active_account_and_profile(db)?;
    Ok((
        acc.ok_or_else(|| AppError::Internal("Account load failed".into()))?,
        prof,
    ))
}

pub fn list_accounts(db: &Database) -> AppResult<Vec<PublicAccount>> {
    db.with_conn(|c| {
        let mut stmt = c.prepare(
            "SELECT id, username, email, avatar, profile_id, provider, use_for_saves, created_at FROM accounts ORDER BY created_at ASC",
        )?;
        let rows = stmt.query_map([], |r| {
            let username: String = r.get(1)?;
            let provider: String = r.get(5)?;
            Ok(PublicAccount {
                id: r.get(0)?,
                username: username.clone(),
                name: username,
                email: r.get(2)?,
                avatar: r.get(3)?,
                profile_id: r.get(4)?,
                is_google: provider == "google",
                provider,
                cloud_account_id: None,
                use_for_saves: r.get::<_, i64>(6)? != 0,
                created_at: r.get(7)?,
            })
        })?;
        let mut out = Vec::new();
        for item in rows {
            out.push(item?);
        }
        Ok(out)
    })
}

pub fn switch_account(db: &Database, account_id: &str) -> AppResult<(PublicAccount, Option<ProfileRecord>)> {
    let accs = list_accounts(db)?;
    let found = accs
        .into_iter()
        .find(|a| a.id == account_id)
        .ok_or_else(|| AppError::NotFound("Account not found".into()))?;
    db.set_metadata("active_account_id", &found.id)?;
    db.set_metadata("active_profile_id", &found.profile_id)?;
    let (acc, prof) = get_active_account_and_profile(db)?;
    Ok((
        acc.ok_or_else(|| AppError::Internal("Account switch failed".into()))?,
        prof,
    ))
}

pub fn logout_account(db: &Database) -> AppResult<()> {
    db.set_metadata("active_account_id", "")?;
    Ok(())
}

pub fn delete_account(db: &Database, account_id: &str) -> AppResult<()> {
    db.with_conn(|c| {
        c.execute("DELETE FROM accounts WHERE id=?1", params![account_id])?;
        Ok(())
    })?;
    if db.get_metadata("active_account_id")?.as_deref() == Some(account_id) {
        db.set_metadata("active_account_id", "")?;
    }
    Ok(())
}

pub fn sync_google_account_record(
    db: &Database,
    email: &str,
    name: Option<&str>,
    avatar: Option<&str>,
) -> AppResult<(PublicAccount, ProfileRecord)> {
    let mail = email.trim().to_lowercase();
    let uname = name
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| mail.split('@').next().unwrap_or("AzmeusUser").to_string());
    let av = avatar.unwrap_or("icons/icon.png");

    let existing: Option<(String, String)> = db.with_conn(|c| {
        let mut stmt = c.prepare("SELECT id, profile_id FROM accounts WHERE LOWER(email)=?1 LIMIT 1")?;
        let mut rows = stmt.query(params![mail])?;
        if let Some(r) = rows.next()? {
            Ok(Some((r.get(0)?, r.get(1)?)))
        } else {
            Ok(None)
        }
    })?;

    let (acc_id, prof_id) = if let Some((eid, pid)) = existing {
        db.with_conn(|c| {
            c.execute(
                "UPDATE accounts SET username=?1, avatar=?2, provider='google' WHERE id=?3",
                params![uname, av, eid],
            )?;
            Ok(())
        })?;
        (eid, pid)
    } else {
        let now = Utc::now().to_rfc3339();
        let ts = Utc::now().timestamp_millis();
        let aid = format!("gacc_{}", ts);
        let pid = format!("prof_{}", ts);
        db.with_conn(|c| {
            c.execute(
                "INSERT INTO profiles (id, name, avatar, created_at, level, xp) VALUES (?1,?2,?3,?4,1,0)",
                params![pid, uname, av, now],
            )?;
            c.execute(
                "INSERT INTO accounts (id, username, email, password_salt, password_hash, avatar, profile_id, provider, use_for_saves, created_at)
                 VALUES (?1,?2,?3,'','',?4,?5,'google',1,?6)",
                params![aid, uname, mail, av, pid, now],
            )?;
            Ok(())
        })?;
        // Wait: parameter count above had 6 placeholders? Let's fix the SQL to match exact columns
        (aid, pid)
    };

    db.set_metadata("active_account_id", &acc_id)?;
    db.set_metadata("active_profile_id", &prof_id)?;
    let (acc, prof) = get_active_account_and_profile(db)?;
    Ok((
        acc.ok_or_else(|| AppError::Internal("Google account sync failed".into()))?,
        prof.ok_or_else(|| AppError::Internal("Profile sync failed".into()))?,
    ))
}
