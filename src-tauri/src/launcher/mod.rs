use crate::db::Database;
use crate::error::{AppError, AppResult};
use crate::library;
use crate::paths::validate_safe_user_path;
use chrono::Utc;
use rusqlite::params;
use serde::Serialize;
use std::collections::HashMap;
use std::path::Path;
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GameSessionInfo {
    pub id: String,
    pub installation_id: String,
    pub title: String,
    pub pid: u32,
    pub start_time_ms: i64,
    pub elapsed_seconds: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionEndedEvent {
    pub session_id: String,
    pub installation_id: String,
    pub duration_seconds: i64,
    pub total_play_time_seconds: i64,
}

pub struct ActiveSession {
    pub info: GameSessionInfo,
    pub started_instant: Instant,
    pub child: Option<Child>,
}

#[derive(Clone, Default)]
pub struct ProcessManager {
    pub sessions: Arc<Mutex<HashMap<String, ActiveSession>>>,
}

impl ProcessManager {
    pub fn list_running(&self) -> Vec<GameSessionInfo> {
        let Ok(guard) = self.sessions.lock() else {
            return Vec::new();
        };
        guard
            .values()
            .map(|s| {
                let mut info = s.info.clone();
                info.elapsed_seconds = s.started_instant.elapsed().as_secs() as i64;
                info
            })
            .collect()
    }

    pub fn launch_game(
        &self,
        app: &AppHandle,
        db: &Database,
        installation_id: &str,
        emulator_path: Option<String>,
        emulator_args: Option<String>,
    ) -> AppResult<GameSessionInfo> {
        let inst = library::get_installation_by_id(db, installation_id)?
            .ok_or_else(|| AppError::NotFound(format!("Installation not found: {}", installation_id)))?;

        if let Ok(guard) = self.sessions.lock() {
            if let Some(existing) = guard.values().find(|s| s.info.installation_id == inst.id) {
                return Ok(existing.info.clone());
            }
        }

        let exe_path = validate_safe_user_path(&inst.executable_path)?;
        if !exe_path.exists() {
            return Err(AppError::NotFound(format!(
                "Executable not found: {}",
                exe_path.display()
            )));
        }

        let mut args: Vec<String> = Vec::new();
        if let Some(raw_args) = &inst.launch_arguments {
            args.extend(split_shell_args(raw_args));
        }

        let (target_cmd, working_dir) = if let Some(emu_raw) = emulator_path.filter(|s| !s.trim().is_empty()) {
            let emu_pb = validate_safe_user_path(&emu_raw)?;
            if !emu_pb.exists() {
                return Err(AppError::NotFound(format!("Emulator not found: {}", emu_pb.display())));
            }
            let mut emu_vec = emulator_args
                .as_deref()
                .map(split_shell_args)
                .unwrap_or_default();
            emu_vec.extend(args);
            emu_vec.push(exe_path.to_string_lossy().to_string());
            args = emu_vec;
            let wd = emu_pb
                .parent()
                .map(|p| p.to_path_buf())
                .unwrap_or_else(|| Path::new(".").to_path_buf());
            (emu_pb, wd)
        } else {
            let wd = if !inst.working_dir.trim().is_empty() && Path::new(&inst.working_dir).exists() {
                Path::new(&inst.working_dir).to_path_buf()
            } else {
                exe_path
                    .parent()
                    .map(|p| p.to_path_buf())
                    .unwrap_or_else(|| Path::new(".").to_path_buf())
            };
            (exe_path.clone(), wd)
        };

        let child = Command::new(&target_cmd)
            .args(&args)
            .current_dir(&working_dir)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()?;

        let pid = child.id();
        let session_id = format!("sess_{}_{}", inst.id, Utc::now().timestamp_millis());
        let info = GameSessionInfo {
            id: session_id.clone(),
            installation_id: inst.id.clone(),
            title: inst.title.clone(),
            pid,
            start_time_ms: Utc::now().timestamp_millis(),
            elapsed_seconds: 0,
        };

        if let Ok(mut guard) = self.sessions.lock() {
            guard.insert(
                session_id.clone(),
                ActiveSession {
                    info: info.clone(),
                    started_instant: Instant::now(),
                    child: Some(child),
                },
            );
        }

        let _ = app.emit(
            "game://session-started",
            serde_json::json!({
                "sessionId": session_id,
                "installationId": inst.id,
                "title": inst.title,
                "pid": pid
            }),
        );

        // Background watcher waits cleanly on child exit without global polling when idle
        let sessions_arc = self.sessions.clone();
        let db_clone = db.clone();
        let app_clone = app.clone();
        let inst_id = inst.id.clone();
        let sess_key = info.id.clone();

        std::thread::spawn(move || {
            loop {
                std::thread::sleep(Duration::from_millis(750));
                let mut exited = false;
                let elapsed_secs;
                if let Ok(mut guard) = sessions_arc.lock() {
                    if let Some(sess) = guard.get_mut(&sess_key) {
                        elapsed_secs = sess.started_instant.elapsed().as_secs() as i64;
                        if let Some(ch) = sess.child.as_mut() {
                            match ch.try_wait() {
                                Ok(Some(_)) | Err(_) => exited = true,
                                Ok(None) => {}
                            }
                        } else {
                            exited = true;
                        }
                    } else {
                        break;
                    }
                    if exited {
                        guard.remove(&sess_key);
                    }
                } else {
                    break;
                }

                if exited {
                    let total_pt = finalize_playtime(&db_clone, &inst_id, elapsed_secs).unwrap_or(0);
                    let _ = app_clone.emit(
                        "game://session-ended",
                        SessionEndedEvent {
                            session_id: sess_key,
                            installation_id: inst_id,
                            duration_seconds: elapsed_secs,
                            total_play_time_seconds: total_pt,
                        },
                    );
                    break;
                }
            }
        });

        Ok(info)
    }

    pub fn kill_game(&self, session_or_inst_id: &str) -> AppResult<()> {
        let pid_to_kill = {
            let mut guard = self
                .sessions
                .lock()
                .map_err(|_| AppError::Internal("Session mutex poisoned".into()))?;
            let found_key = guard
                .iter()
                .find(|(k, v)| *k == session_or_inst_id || v.info.installation_id == session_or_inst_id)
                .map(|(k, _)| k.clone());
            if let Some(k) = found_key {
                guard.get_mut(&k).map(|s| s.info.pid)
            } else {
                None
            }
        };

        if let Some(pid) = pid_to_kill {
            #[cfg(target_os = "windows")]
            {
                use std::os::windows::process::CommandExt;
                const CREATE_NO_WINDOW: u32 = 0x08000000;
                let _ = Command::new("taskkill")
                    .args(["/F", "/T", "/PID", &pid.to_string()])
                    .creation_flags(CREATE_NO_WINDOW)
                    .output();
            }
            #[cfg(not(target_os = "windows"))]
            {
                let _ = Command::new("kill").args(["-9", &pid.to_string()]).output();
            }
        }
        Ok(())
    }
}

fn finalize_playtime(db: &Database, inst_id: &str, elapsed_secs: i64) -> AppResult<i64> {
    let now_iso = Utc::now().to_rfc3339();
    db.with_conn(|c| {
        c.execute(
            "UPDATE library_installations
             SET total_play_time_seconds = total_play_time_seconds + ?1,
                 last_played_at = ?2
             WHERE id = ?3",
            params![elapsed_secs.max(0), now_iso, inst_id],
        )?;
        let total: i64 = c
            .query_row(
                "SELECT total_play_time_seconds FROM library_installations WHERE id = ?1",
                params![inst_id],
                |r| r.get(0),
            )
            .unwrap_or(0);
        Ok(total)
    })
}

fn split_shell_args(raw: &str) -> Vec<String> {
    let mut args = Vec::new();
    let mut current = String::new();
    let mut in_quotes = false;
    for ch in raw.chars() {
        match ch {
            '"' => in_quotes = !in_quotes,
            c if c.is_whitespace() && !in_quotes => {
                if !current.is_empty() {
                    args.push(std::mem::take(&mut current));
                }
            }
            c => current.push(c),
        }
    }
    if !current.is_empty() {
        args.push(current);
    }
    args
}
