use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Condvar, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager, State};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

fn default_platform() -> String {
    "pc".to_string()
}

fn default_status() -> String {
    "ready".to_string()
}

fn default_added_at() -> String {
    use std::time::SystemTime;
    let now = SystemTime::now();
    let duration = now
        .duration_since(SystemTime::UNIX_EPOCH)
        .unwrap_or_default();
    let secs = duration.as_secs();
    format!("{secs}")
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Installation {
    pub id: String,
    #[serde(default)]
    pub game_id: Option<String>,
    pub title: String,
    #[serde(default = "default_platform")]
    pub platform: String,
    #[serde(default)]
    pub executable_path: String,
    #[serde(default)]
    pub working_dir: Option<String>,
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
    #[serde(default = "default_added_at")]
    pub added_at: String,
    #[serde(default)]
    pub last_played_at: Option<String>,
    #[serde(default)]
    pub total_play_time_seconds: u64,
    #[serde(default = "default_status")]
    pub status: String,
    #[serde(default)]
    pub user_tags: Vec<String>,
    #[serde(default)]
    pub uris: Option<Vec<String>>,
    #[serde(default)]
    pub file_size: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Session {
    pub id: String,
    pub installation_id: String,
    pub pid: u32,
    pub started_at: String,
    pub duration_seconds: Option<u64>,
}

pub struct ActiveSession {
    pub installation_id: String,
    pub pid: u32,
    pub start_time: Instant,
    pub started_at_iso: String,
    pub child: Option<Child>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadTask {
    pub id: String,
    pub title: String,
    pub url: String,
    pub destination_path: String,
    pub file_name: String,
    #[serde(default)]
    pub target_extract_dir: Option<String>,
    #[serde(default)]
    pub auto_extract: bool,
    #[serde(default)]
    pub auto_add_to_library: bool,
    #[serde(default)]
    pub downloaded_bytes: u64,
    #[serde(default)]
    pub total_bytes: u64,
    #[serde(default)]
    pub progress_percent: f32,
    #[serde(default)]
    pub speed_bytes_per_sec: u64,
    #[serde(default)]
    pub status: String, // "downloading", "paused", "completed", "error", "cancelled"
    #[serde(default)]
    pub error_message: Option<String>,
    #[serde(default)]
    pub max_download_kbps: u64,
}

pub struct DownloadController {
    pub cancel_flag: Arc<AtomicBool>,
    pub pause_flag: Arc<AtomicBool>,
    pub task: Arc<Mutex<DownloadTask>>,
    pub wake: Arc<(Mutex<()>, Condvar)>,
}

pub struct AppState {
    pub sessions: Arc<Mutex<HashMap<String, ActiveSession>>>,
    pub downloads: Arc<Mutex<HashMap<String, DownloadController>>>,
}

fn get_library_file_path(app: &AppHandle) -> PathBuf {
    if let Ok(app_dir) = app.path().app_data_dir() {
        let _ = fs::create_dir_all(&app_dir);
        let path = app_dir.join("library.json");
        return path;
    }
    PathBuf::from("library.json")
}

fn load_library_from_disk(path: &Path) -> Vec<Installation> {
    if path.exists() {
        if let Ok(data) = fs::read_to_string(path) {
            if let Ok(items) = serde_json::from_str::<Vec<Installation>>(&data) {
                return items;
            }
        }
    }
    Vec::new()
}

fn save_library_to_disk(path: &Path, items: &[Installation]) -> Result<(), String> {
    let json_text = serde_json::to_string_pretty(items).map_err(|e| e.to_string())?;
    fs::write(path, json_text).map_err(|e| e.to_string())
}

fn get_root_library_paths() -> Vec<PathBuf> {
    let mut root_paths = Vec::new();
    if let Ok(exe) = std::env::current_exe() {
        if let Some(parent) = exe.parent() {
            root_paths.push(parent.join("library_installations.json"));
            root_paths.push(parent.join("../../library_installations.json"));
        }
    }
    if let Ok(cwd) = std::env::current_dir() {
        root_paths.push(cwd.join("library_installations.json"));
    }
    root_paths
}

fn persist_library_everywhere(app: &AppHandle, items: &[Installation]) {
    let lib_path = get_library_file_path(app);
    let _ = save_library_to_disk(&lib_path, items);
    for rp in get_root_library_paths() {
        if rp.exists() {
            let _ = save_library_to_disk(&rp, items);
        }
    }
}

#[tauri::command]
fn get_library(app: AppHandle) -> Result<Vec<Installation>, String> {
    let path = get_library_file_path(&app);
    let mut items = load_library_from_disk(&path);

    // Merge from project root library_installations.json if available
    for rp in get_root_library_paths() {
        if rp.exists() {
            let from_root = load_library_from_disk(&rp);
            for ri in from_root {
                if !items.iter().any(|it| it.id == ri.id || it.title.eq_ignore_ascii_case(&ri.title)) {
                    items.push(ri);
                }
            }
            break;
        }
    }

    // Verificar status do executável de cada item no Windows
    for item in items.iter_mut() {
        if item.executable_path.trim().is_empty() {
            item.status = "not_installed".to_string();
        } else {
            let exe_path = Path::new(&item.executable_path);
            if !exe_path.exists() {
                item.status = "missing_executable".to_string();
            } else if item.status == "missing_executable" || item.status == "not_installed" {
                item.status = "ready".to_string();
            }
        }
    }
    Ok(items)
}

#[tauri::command]
fn save_installation(app: AppHandle, installation: Installation) -> Result<Installation, String> {
    let path = get_library_file_path(&app);
    let mut items = load_library_from_disk(&path);

    for rp in get_root_library_paths() {
        if rp.exists() {
            let from_root = load_library_from_disk(&rp);
            for ri in from_root {
                if !items.iter().any(|it| it.id == ri.id) {
                    items.push(ri);
                }
            }
            break;
        }
    }

    if let Some(pos) = items.iter().position(|i| i.id == installation.id) {
        items[pos] = installation.clone();
    } else {
        items.push(installation.clone());
    }

    persist_library_everywhere(&app, &items);
    let _ = app.emit("library://updated", serde_json::json!({ "action": "saved", "id": installation.id }));
    Ok(installation)
}

#[tauri::command]
fn delete_installation(app: AppHandle, id: String) -> Result<bool, String> {
    let path = get_library_file_path(&app);
    let mut items = load_library_from_disk(&path);

    for rp in get_root_library_paths() {
        if rp.exists() {
            let from_root = load_library_from_disk(&rp);
            for ri in from_root {
                if !items.iter().any(|it| it.id == ri.id) {
                    items.push(ri);
                }
            }
            break;
        }
    }

    let initial_len = items.len();
    items.retain(|i| i.id != id);

    if items.len() < initial_len {
        persist_library_everywhere(&app, &items);
        let _ = app.emit("library://updated", serde_json::json!({ "action": "deleted", "id": id }));
        Ok(true)
    } else {
        Ok(false)
    }
}

fn parse_command_arguments(args_str: &str) -> Vec<String> {
    let mut args = Vec::new();
    let mut current = String::new();
    let mut in_quotes = false;
    let mut quote_char = '"';

    for c in args_str.chars() {
        if in_quotes {
            if c == quote_char {
                in_quotes = false;
            } else {
                current.push(c);
            }
        } else if c == '"' || c == '\'' {
            in_quotes = true;
            quote_char = c;
        } else if c.is_whitespace() {
            if !current.is_empty() {
                args.push(current);
                current = String::new();
            }
        } else {
            current.push(c);
        }
    }
    if !current.is_empty() {
        args.push(current);
    }
    args
}

#[tauri::command]
fn launch_game(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    emulator_path: Option<String>,
    emulator_args: Option<String>,
) -> Result<Session, String> {
    let lib_path = get_library_file_path(&app);
    let mut items = load_library_from_disk(&lib_path);

    for rp in get_root_library_paths() {
        if rp.exists() {
            let from_root = load_library_from_disk(&rp);
            for ri in from_root {
                if !items.iter().any(|it| it.id == ri.id) {
                    items.push(ri);
                }
            }
            break;
        }
    }

    let mut installation = items
        .iter()
        .find(|i| i.id == id)
        .cloned()
        .ok_or_else(|| format!("Jogo com ID '{}' não encontrado na biblioteca.", id))?;

    let mut exe_path = PathBuf::from(&installation.executable_path);

    // Auto-recuperação se o caminho original não existir mais
    if !exe_path.exists() {
        let mut resolved: Option<(PathBuf, PathBuf)> = None;

        // 1. Verificar dentro da pasta working_dir e subpastas imediatas
        if let Some(wd) = &installation.working_dir {
            let wd_path = Path::new(wd);
            if wd_path.exists() {
                if let Ok(entries) = fs::read_dir(wd_path) {
                    for entry in entries.flatten() {
                        let p = entry.path();
                        if p.is_file() && p.extension().map_or(false, |ext| ext.eq_ignore_ascii_case("exe")) {
                            resolved = Some((p, wd_path.to_path_buf()));
                            break;
                        } else if p.is_dir() {
                            if let Ok(sub_entries) = fs::read_dir(&p) {
                                for sub_entry in sub_entries.flatten() {
                                    let sub_p = sub_entry.path();
                                    if sub_p.is_file() && sub_p.extension().map_or(false, |ext| ext.eq_ignore_ascii_case("exe")) {
                                        resolved = Some((sub_p, p.clone()));
                                        break;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // 2. Busca em caminhos conhecidos de RecompLauncher se ainda não resolvido
        if resolved.is_none() {
            let title_lower = installation.title.to_lowercase();
            if title_lower.contains("zelda") || title_lower.contains("ocarina") {
                let cand = Path::new("D:\\Games\\RecompLauncher\\Nintendo Switch\\Zelda Ocarina of Time\\Longshot\\longshot.exe");
                if cand.exists() {
                    resolved = Some((cand.to_path_buf(), cand.parent().unwrap().to_path_buf()));
                }
            } else if title_lower.contains("wipeout") {
                let cand = Path::new("D:\\Games\\RecompLauncher\\Playstation\\wipeout\\WipEout.exe");
                if cand.exists() {
                    resolved = Some((cand.to_path_buf(), cand.parent().unwrap().to_path_buf()));
                }
            }
        }

        if let Some((new_exe, new_wd)) = resolved {
            installation.executable_path = new_exe.to_string_lossy().to_string();
            installation.working_dir = Some(new_wd.to_string_lossy().to_string());
            exe_path = new_exe;

            // Salvar autocorreção para não falhar mais
            if let Some(pos) = items.iter().position(|i| i.id == installation.id) {
                items[pos] = installation.clone();
                persist_library_everywhere(&app, &items);
            }
        } else {
            return Err(format!(
                "Executável não encontrado no caminho: {}",
                installation.executable_path
            ));
        }
    }

    let working_dir = match &installation.working_dir {
        Some(dir) if !dir.trim().is_empty() && Path::new(dir).exists() => PathBuf::from(dir),
        _ => exe_path
            .parent()
            .map(|p| p.to_path_buf())
            .unwrap_or_else(|| PathBuf::from(".")),
    };

    let mut cmd = if let Some(ref emu_exe_raw) = emulator_path {
        let emu_exe = PathBuf::from(emu_exe_raw.trim());
        if !emu_exe.exists() {
            return Err(format!("Emulador não encontrado no caminho: {}", emu_exe_raw));
        }
        let emu_wd = emu_exe.parent().map(|p| p.to_path_buf()).unwrap_or_else(|| working_dir.clone());
        let mut c = Command::new(&emu_exe);
        c.current_dir(&emu_wd);
        if let Some(ref e_args) = emulator_args {
            for arg in parse_command_arguments(e_args.trim()) {
                c.arg(arg);
            }
        }
        if let Some(args_str) = &installation.launch_arguments {
            for arg in parse_command_arguments(args_str.trim()) {
                c.arg(arg);
            }
        }
        c.arg(&exe_path);
        c
    } else {
        let mut c = Command::new(&exe_path);
        c.current_dir(&working_dir);

        // Adicionar argumentos de lançamento se fornecidos
        if let Some(args_str) = &installation.launch_arguments {
            let trimmed = args_str.trim();
            if !trimmed.is_empty() {
                for arg in parse_command_arguments(trimmed) {
                    c.arg(arg);
                }
            }
        }

        // Se houver arquivo alvo (ROM / ISO), adiciona como argumento
        if let Some(target) = &installation.target_file_path {
            let trimmed = target.trim();
            if !trimmed.is_empty() {
                c.arg(trimmed);
            }
        }
        c
    };

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Falha ao iniciar processo do jogo: {}", e))?;

    let pid = child.id();
    let session_id = format!("sess_{}", pid);
    let started_at_iso = chrono_lite_iso();

    let session = Session {
        id: session_id.clone(),
        installation_id: id.clone(),
        pid,
        started_at: started_at_iso.clone(),
        duration_seconds: None,
    };

    // Registrar sessão ativa
    {
        let mut map = state.sessions.lock().unwrap();
        map.insert(
            session_id.clone(),
            ActiveSession {
                installation_id: id.clone(),
                pid,
                start_time: Instant::now(),
                started_at_iso,
                child: None,
            },
        );
    }

    let _ = app.emit("game://session-started", &session);

    // Spawn monitor thread to detect game process termination and persist playtime
    let app_clone = app.clone();
    let sessions_map_clone = Arc::clone(&state.sessions);
    let session_id_clone = session_id.clone();
    let installation_id_clone = id.clone();

    std::thread::spawn(move || {
        let exit_status = child.wait();
        let exit_code = exit_status.map(|s| s.code().unwrap_or(0)).unwrap_or(-1);

        let mut duration = 0u64;
        {
            let mut map = sessions_map_clone.lock().unwrap();
            if let Some(active) = map.remove(&session_id_clone) {
                duration = active.start_time.elapsed().as_secs();
            }
        }

        // Atualizar biblioteca persistente em todos os locais (AppData e raiz do projeto)
        let lib_path = get_library_file_path(&app_clone);
        let mut lib_items = load_library_from_disk(&lib_path);
        for rp in get_root_library_paths() {
            if rp.exists() {
                let from_root = load_library_from_disk(&rp);
                for ri in from_root {
                    if !lib_items.iter().any(|it| it.id == ri.id) {
                        lib_items.push(ri);
                    }
                }
                break;
            }
        }

        let mut total_playtime = 0u64;
        if let Some(item) = lib_items.iter_mut().find(|i| i.id == installation_id_clone) {
            item.total_play_time_seconds += duration;
            total_playtime = item.total_play_time_seconds;
            item.last_played_at = Some(chrono_lite_iso());
            item.status = "ready".to_string();
            persist_library_everywhere(&app_clone, &lib_items);
        }

        let _ = app_clone.emit(
            "game://session-ended",
            serde_json::json!({
                "sessionId": session_id_clone,
                "installationId": installation_id_clone,
                "durationSeconds": duration,
                "totalPlayTimeSeconds": total_playtime,
                "exitCode": exit_code
            }),
        );
        let _ = app_clone.emit("library://updated", serde_json::json!({ "action": "session_ended", "id": installation_id_clone }));
    });

    Ok(session)
}

#[tauri::command]
fn kill_game(state: State<'_, AppState>, session_id: String) -> Result<bool, String> {
    let mut map = state.sessions.lock().unwrap();
    if let Some(active) = map.get_mut(&session_id) {
        if let Some(child) = &mut active.child {
            let _ = child.kill();
        } else {
            // No Windows, encerra via comando taskkill por PID de forma segura
            #[cfg(target_os = "windows")]
            {
                let _ = Command::new("taskkill")
                    .args(["/PID", &active.pid.to_string(), "/F", "/T"])
                    .creation_flags(0x08000000)
                    .output();
            }
            #[cfg(not(target_os = "windows"))]
            {
                let _ = Command::new("kill")
                    .args(["-9", &active.pid.to_string()])
                    .output();
            }
        }
        return Ok(true);
    }
    Ok(false)
}

#[tauri::command]
fn get_running_games(state: State<'_, AppState>) -> Result<Vec<Session>, String> {
    let map = state.sessions.lock().unwrap();
    let mut list = Vec::new();
    for (sid, sess) in map.iter() {
        list.push(Session {
            id: sid.clone(),
            installation_id: sess.installation_id.clone(),
            pid: sess.pid,
            started_at: sess.started_at_iso.clone(),
            duration_seconds: Some(sess.start_time.elapsed().as_secs()),
        });
    }
    Ok(list)
}

#[tauri::command]
fn open_folder(path: String) -> Result<bool, String> {
    let target = Path::new(&path);
    if !target.exists() {
        return Err(format!("O caminho informado não existe: {}", path));
    }
    #[cfg(target_os = "windows")]
    {
        let _ = Command::new("explorer").arg(path).spawn();
        Ok(true)
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(false)
    }
}

#[tauri::command]
fn app_open_url(url: String) -> Result<bool, String> {
    if !url.starts_with("http://") && !url.starts_with("https://") {
        return Err("Apenas URLs http e https são permitidas".to_string());
    }
    #[cfg(target_os = "windows")]
    {
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let _ = Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", "Start-Process -FilePath $env:AZ_URL"])
            .env("AZ_URL", &url)
            .creation_flags(CREATE_NO_WINDOW)
            .spawn();
        Ok(true)
    }
    #[cfg(target_os = "macos")]
    {
        let _ = Command::new("open").arg(&url).spawn();
        Ok(true)
    }
    #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
    {
        let _ = Command::new("xdg-open").arg(&url).spawn();
        Ok(true)
    }
}

// =========================================================================
// AGENTE 3: MOTOR DE DOWNLOADS & EXTRAÇÃO NATIVO EM RUST
// =========================================================================

#[tauri::command]
fn start_download(
    app: AppHandle,
    state: State<'_, AppState>,
    mut task: DownloadTask,
) -> Result<DownloadTask, String> {
    let task_id = task.id.clone();
    let url = task.url.clone();
    let dest_dir = if task.destination_path.trim().is_empty() {
        if let Ok(downloads_dir) = app.path().download_dir() {
            downloads_dir.to_string_lossy().to_string()
        } else {
            "downloads".to_string()
        }
    } else {
        task.destination_path.clone()
    };
    task.destination_path = dest_dir.clone();
    task.status = "downloading".to_string();

    let file_name = if task.file_name.trim().is_empty() {
        let guessed = url
            .split('?')
            .next()
            .unwrap_or("")
            .split('/')
            .last()
            .unwrap_or("game_download.bin");
        if guessed.is_empty() { "game_download.bin".to_string() } else { guessed.to_string() }
    } else {
        task.file_name.clone()
    };
    task.file_name = file_name.clone();

    let cancel_flag = Arc::new(AtomicBool::new(false));
    let pause_flag = Arc::new(AtomicBool::new(false));
    let wake = Arc::new((Mutex::new(()), Condvar::new()));
    let task_ref = Arc::new(Mutex::new(task.clone()));

    {
        let mut map = state.downloads.lock().unwrap();
        map.insert(
            task_id.clone(),
            DownloadController {
                cancel_flag: Arc::clone(&cancel_flag),
                pause_flag: Arc::clone(&pause_flag),
                task: Arc::clone(&task_ref),
                wake: Arc::clone(&wake),
            },
        );
    }

    let app_clone = app.clone();
    let cancel_flag_clone = Arc::clone(&cancel_flag);
    let pause_flag_clone = Arc::clone(&pause_flag);
    let wake_clone = Arc::clone(&wake);
    let auto_extract = task.auto_extract;
    let target_extract_dir = task.target_extract_dir.clone();

    std::thread::spawn(move || {
        let client = match reqwest::blocking::Client::builder()
            .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
            .build() {
                Ok(c) => c,
                Err(e) => {
                    let err_msg = format!("Falha ao inicializar HTTP client: {}", e);
                    let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
                    return;
                }
            };

        let mut response = match client.get(&url)
            .header(reqwest::header::ACCEPT, "*/*")
            .header(reqwest::header::ACCEPT_LANGUAGE, "en-US,en;q=0.9")
            .header(reqwest::header::ACCEPT_ENCODING, "identity")
            .send() {
            Ok(resp) => {
                if !resp.status().is_success() {
                    let err_msg = format!("Erro HTTP {}", resp.status());
                    let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
                    return;
                }
                resp
            },
            Err(e) => {
                let err_msg = format!("Falha na requisição de download: {}", e);
                let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
                return;
            }
        };

        // Alguns servidores não enviam Content-Length no GET; um HEAD permite obter o total
        // e mostrar progresso real em vez de 0% até ao fim.
        let mut total_bytes = response.content_length().unwrap_or(0);
        if total_bytes == 0 {
            if let Ok(head) = client.head(&url).timeout(Duration::from_secs(8)).send() {
                if head.status().is_success() {
                    total_bytes = head.content_length().unwrap_or(0);
                }
            }
        }
        {
            let mut t = task_ref.lock().unwrap();
            t.total_bytes = total_bytes;
            t.status = "downloading".to_string();
        }

        let _ = fs::create_dir_all(&dest_dir);
        let final_dest = Path::new(&dest_dir).join(&file_name);
        let part_dest = Path::new(&dest_dir).join(format!("{}.part", &file_name));

        let mut file = match fs::File::create(&part_dest) {
            Ok(f) => f,
            Err(e) => {
                let err_msg = format!("Falha ao criar arquivo no disco: {}", e);
                let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
                return;
            }
        };

        let mut buffer = [0u8; 65536]; // 64KB buffer
        let mut downloaded = 0u64;
        let mut last_emit = Instant::now();
        let mut bytes_since_last_emit = 0u64;
        let max_kbps = {
            let t = task_ref.lock().unwrap();
            t.max_download_kbps
        };
        let mut window_start = Instant::now();
        let mut window_bytes = 0u64;

        loop {
            if cancel_flag_clone.load(Ordering::Relaxed) {
                drop(file);
                let _ = fs::remove_file(&part_dest);
                {
                    let mut t = task_ref.lock().unwrap();
                    t.status = "cancelled".to_string();
                }
                let _ = app_clone.emit("download://cancelled", serde_json::json!({ "id": task_id }));
                return;
            }

            if pause_flag_clone.load(Ordering::Relaxed) {
                let (lock, cvar) = &*wake_clone;
                let mut guard = lock.lock().unwrap();
                while pause_flag_clone.load(Ordering::Relaxed)
                    && !cancel_flag_clone.load(Ordering::Relaxed)
                {
                    guard = cvar.wait(guard).unwrap();
                }
                drop(guard);
                if cancel_flag_clone.load(Ordering::Relaxed) {
                    continue;
                }
            }

            match response.read(&mut buffer) {
                Ok(0) => break, // Fim da transferência
                Ok(n) => {
                    if let Err(e) = file.write_all(&buffer[..n]) {
                        let err_msg = format!("Erro ao gravar dados no disco: {}", e);
                        let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
                        return;
                    }
                    downloaded += n as u64;
                    bytes_since_last_emit += n as u64;

                    if max_kbps > 0 {
                        window_bytes += n as u64;
                        let max_bps = max_kbps * 1024;
                        let expected_secs = window_bytes as f64 / max_bps as f64;
                        let actual_secs = window_start.elapsed().as_secs_f64();
                        if expected_secs > actual_secs {
                            let sleep_ms = ((expected_secs - actual_secs) * 1000.0).min(1000.0) as u64;
                            if sleep_ms > 5 {
                                std::thread::sleep(Duration::from_millis(sleep_ms));
                            }
                        }
                        if window_start.elapsed() >= Duration::from_secs(1) {
                            window_start = Instant::now();
                            window_bytes = 0;
                        }
                    }

                    let elapsed = last_emit.elapsed();
                    if elapsed.as_millis() >= 200 {
                        let current_speed = (bytes_since_last_emit as f64 / elapsed.as_secs_f64().max(0.001)) as u64;
                        let progress = if total_bytes > 0 {
                            (downloaded as f32 / total_bytes as f32) * 100.0
                        } else {
                            0.0
                        };

                        {
                            let mut t = task_ref.lock().unwrap();
                            t.downloaded_bytes = downloaded;
                            t.speed_bytes_per_sec = current_speed;
                            t.progress_percent = progress;
                        }

                        let _ = app_clone.emit("download://progress", serde_json::json!({
                            "id": task_id,
                            "downloadedBytes": downloaded,
                            "totalBytes": total_bytes,
                            "speedBytesPerSec": current_speed,
                            "progressPercent": progress
                        }));

                        last_emit = Instant::now();
                        bytes_since_last_emit = 0;
                    }
                },
                Err(e) => {
                    let err_msg = format!("Erro na leitura de fluxo: {}", e);
                    let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
                    return;
                }
            }
        }

        drop(file);

        // Validar a transferência antes de declarar conclusão (evita falso 100%).
        let final_progress = if total_bytes > 0 {
            ((downloaded as f64 / total_bytes as f64) * 100.0).min(100.0) as f32
        } else {
            0.0
        };

        if total_bytes > 0 && downloaded == 0 {
            let err_msg = "Nenhum dado transferido do servidor".to_string();
            let _ = fs::remove_file(&part_dest);
            {
                let mut t = task_ref.lock().unwrap();
                t.status = "error".to_string();
                t.error_message = Some(err_msg.clone());
            }
            let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
            return;
        }

        if total_bytes > 0 && downloaded < (total_bytes * 9 / 10) {
            let err_msg = format!(
                "Transferência truncada: {} de {} bytes recebidos",
                downloaded, total_bytes
            );
            let _ = fs::remove_file(&part_dest);
            {
                let mut t = task_ref.lock().unwrap();
                t.downloaded_bytes = downloaded;
                t.total_bytes = total_bytes;
                t.progress_percent = final_progress;
                t.speed_bytes_per_sec = 0;
                t.status = "error".to_string();
                t.error_message = Some(err_msg.clone());
            }
            let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
            return;
        }

        // Renomear arquivo temporário .part para nome final
        if final_dest.exists() {
            if let Err(e) = fs::remove_file(&final_dest) {
                let err_msg = format!("Falha ao substituir arquivo existente: {}", e);
                let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
                return;
            }
        }
        if let Err(e) = fs::rename(&part_dest, &final_dest) {
            let err_msg = format!("Falha ao finalizar arquivo de download: {}", e);
            let _ = app_clone.emit("download://error", serde_json::json!({ "id": task_id, "error": err_msg }));
            return;
        }

        // Emitir o progresso final antes do evento de conclusão.
        {
            let mut t = task_ref.lock().unwrap();
            t.downloaded_bytes = downloaded;
            t.total_bytes = if total_bytes > 0 { total_bytes } else { downloaded };
            t.progress_percent = final_progress;
            t.speed_bytes_per_sec = 0;
        }
        let _ = app_clone.emit("download://progress", serde_json::json!({
            "id": task_id,
            "downloadedBytes": downloaded,
            "totalBytes": if total_bytes > 0 { total_bytes } else { downloaded },
            "speedBytesPerSec": 0,
            "progressPercent": final_progress
        }));

        {
            let mut t = task_ref.lock().unwrap();
            t.status = "completed".to_string();
            t.progress_percent = 100.0;
            t.downloaded_bytes = downloaded;
            t.total_bytes = if total_bytes > 0 { total_bytes } else { downloaded };
            t.speed_bytes_per_sec = 0;
        }

        // Extração automática caso solicitado
        let mut extracted_path = None;
        if auto_extract {
            let extract_target = target_extract_dir.unwrap_or_else(|| {
                final_dest.parent().map(|p| p.to_string_lossy().to_string()).unwrap_or_else(|| ".".to_string())
            });
            let _ = fs::create_dir_all(&extract_target);
            let lower = file_name.to_lowercase();
            if lower.ends_with(".zip") || lower.ends_with(".tar") || lower.ends_with(".tar.gz") {
                #[cfg(target_os = "windows")]
                {
                    let mut cmd = Command::new("tar");
                    cmd.args(["-xf", final_dest.to_str().unwrap_or(""), "-C", &extract_target]);
                    cmd.creation_flags(0x08000000);
                    let _ = cmd.output();
                }
                extracted_path = Some(extract_target);
            }
        }

        let _ = app_clone.emit("download://completed", serde_json::json!({
            "id": task_id,
            "filePath": final_dest.to_str().unwrap_or(""),
            "extractedPath": extracted_path
        }));
    });

    Ok(task)
}

#[tauri::command]
fn pause_download(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    let map = state.downloads.lock().unwrap();
    if let Some(ctrl) = map.get(&id) {
        ctrl.pause_flag.store(true, Ordering::Relaxed);
        {
            let mut t = ctrl.task.lock().unwrap();
            t.status = "paused".to_string();
            t.speed_bytes_per_sec = 0;
        }
        ctrl.wake.1.notify_all();
        return Ok(true);
    }
    Ok(false)
}

#[tauri::command]
fn resume_download(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    let map = state.downloads.lock().unwrap();
    if let Some(ctrl) = map.get(&id) {
        ctrl.pause_flag.store(false, Ordering::Relaxed);
        {
            let mut t = ctrl.task.lock().unwrap();
            t.status = "downloading".to_string();
        }
        ctrl.wake.1.notify_all();
        return Ok(true);
    }
    Ok(false)
}

#[tauri::command]
fn cancel_download(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    let mut map = state.downloads.lock().unwrap();
    if let Some(ctrl) = map.remove(&id) {
        ctrl.cancel_flag.store(true, Ordering::Relaxed);
        ctrl.wake.1.notify_all();
        return Ok(true);
    }
    Ok(false)
}

#[tauri::command]
fn get_active_downloads(state: State<'_, AppState>) -> Result<Vec<DownloadTask>, String> {
    let map = state.downloads.lock().unwrap();
    let mut list = Vec::new();
    for (_id, ctrl) in map.iter() {
        if let Ok(t) = ctrl.task.lock() {
            list.push(t.clone());
        }
    }
    Ok(list)
}

#[tauri::command]
fn extract_archive(archive_path: String, destination_dir: String) -> Result<bool, String> {
    let src = Path::new(&archive_path);
    if !src.exists() {
        return Err(format!("Arquivo não encontrado: {}", archive_path));
    }
    let _ = fs::create_dir_all(&destination_dir);

    #[cfg(target_os = "windows")]
    {
        let mut cmd = Command::new("tar");
        cmd.args(["-xf", &archive_path, "-C", &destination_dir]);
        cmd.creation_flags(0x08000000);
        let output = cmd
            .output()
            .map_err(|e| format!("Falha ao executar extração via tar: {}", e))?;
        if output.status.success() {
            Ok(true)
        } else {
            let err_txt = String::from_utf8_lossy(&output.stderr);
            Err(format!("Falha na extração: {}", err_txt))
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(false)
    }
}

#[tauri::command]
async fn pick_file(filter: Option<String>, title: Option<String>) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        #[cfg(target_os = "windows")]
        {
            let filter_str = filter.unwrap_or_else(|| "Executables & Games (*.exe;*.iso;*.bin;*.chd;*.cso;*.bat;*.cmd;*.z64;*.n64;*.nsp;*.xci)|*.exe;*.iso;*.bin;*.chd;*.cso;*.bat;*.cmd;*.z64;*.n64;*.nsp;*.xci|All Files (*.*)|*.*".to_string());
            let title_str = title.unwrap_or_else(|| "Select executable or file".to_string());
            let script = format!(
                "Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing; [System.Windows.Forms.Application]::EnableVisualStyles(); $d = New-Object System.Windows.Forms.OpenFileDialog; $d.Title = '{}'; $d.Filter = '{}'; $d.RestoreDirectory = $true; $res = $d.ShowDialog(); if ($res -eq [System.Windows.Forms.DialogResult]::OK -and $d.FileName) {{ [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Write-Output $d.FileName }}",
                title_str.replace('\'', "''"),
                filter_str.replace('\'', "''")
            );
            let mut cmd = Command::new("powershell");
            cmd.args(["-NoProfile", "-Sta", "-WindowStyle", "Hidden", "-Command", &script]);
            cmd.creation_flags(0x08000000);
            let output = cmd.output().map_err(|e| format!("Failed to open file dialog: {}", e))?;
            let res = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if res.is_empty() {
                Ok(None)
            } else {
                Ok(Some(res))
            }
        }
        #[cfg(not(target_os = "windows"))]
        {
            Ok(None)
        }
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn pick_directory(title: Option<String>) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        #[cfg(target_os = "windows")]
        {
            let title_str = title.unwrap_or_else(|| "Select folder".to_string());
            let script = format!(
                "Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing; [System.Windows.Forms.Application]::EnableVisualStyles(); $d = New-Object System.Windows.Forms.FolderBrowserDialog; $d.Description = '{}'; $d.ShowNewFolderButton = $true; $res = $d.ShowDialog(); if ($res -eq [System.Windows.Forms.DialogResult]::OK -and $d.SelectedPath) {{ [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Write-Output $d.SelectedPath }}",
                title_str.replace('\'', "''")
            );
            let mut cmd = Command::new("powershell");
            cmd.args(["-NoProfile", "-Sta", "-WindowStyle", "Hidden", "-Command", &script]);
            cmd.creation_flags(0x08000000);
            let output = cmd.output().map_err(|e| format!("Failed to open folder dialog: {}", e))?;
            let res = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if res.is_empty() {
                Ok(None)
            } else {
                Ok(Some(res))
            }
        }
        #[cfg(not(target_os = "windows"))]
        {
            Ok(None)
        }
    }).await.map_err(|e| e.to_string())?
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DetectedGame {
    pub id: String,
    pub title: String,
    pub platform: String,
    pub executable_path: String,
    pub working_dir: String,
    pub source: String,
    #[serde(default)]
    pub cover_url: Option<String>,
}

#[tauri::command]
fn scan_installed_games(custom_path: Option<String>) -> Result<Vec<DetectedGame>, String> {
    #[cfg(target_os = "windows")]
    {
        let custom_filter = if let Some(ref p) = custom_path {
            let p_escaped = p.replace('\'', "''");
            format!("$customTarget = '{}'", p_escaped)
        } else {
            "$customTarget = $null".to_string()
        };

        let script = format!(r#"
        {custom_filter}
        $games = @()
        $seen = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)

        function Add-FoundGame($title, $exe, $workdir, $source, $platform) {{
            if (-not $exe -or -not (Test-Path $exe)) {{ return }}
            $norm = $exe.ToLower().Replace('/', '\')
            if ($seen.Contains($norm)) {{ return }}
            $fname = [System.IO.Path]::GetFileName($exe).ToLower()
            if ($fname -match '^(unins\d*|uninstall|setup|installer|crash\w*|report\w*|redist|vcredist|dxsetup|update\w*|patch\w*|helper\w*|service\w*|daemon\w*|agent\w*|tray\w*|notif\w*|cef\w*|nw\w*|ffmpeg|drvinst|unitycrash\w*|chromedriver|notification_helper|easyanticheat|battleye|cleaner|firewallhelper|vc_redist|epicwebhelper|eosauth|cmd|powershell|conhost|bash|git|python\w*|java\w*|javaw|cargo|rustc|azmeus|gamelinker)\.exe$') {{ return }}

            # Exclude known system and non-game software paths
            if ($exe -match '(?i)\\(windows|system32|syswow64|common files|appdata\\(local|roaming)\\(microsoft|google|brave|mozilla|discord|slack|zoom|git|npm|pip|cargo)|program files( \(x86\))?\\(microsoft|google|common files|windows|intel|amd|nvidia|realtek|adobe|dell|hp|lenovo|asus|razer|corsair|logitech))\\') {{ return }}

            # Exclude software titles that match utility blacklist
            if ($title -match '(?i)^(7-zip|winrar|vlc|media player|bittorrent|utorrent|qbittorrent|brave|chrome|firefox|edge|opera|browser|cpuid|crystaldisk|hwinfo|aida64|cpu-z|gpu-z|furmark|msi afterburner|rivatuner|rtss|core temp|benchmark|firealpaca|vanguard|localsend|radmin|filmora|minitool|wallpaper_engine|antigravity|notepad|git|visual studio|code|obs studio|discord|wand|stoat|gemini|medal|nvidia|geforce|driver|bluetooth|realtek|intel|amd|radeon|runtime|redistributable|update|service pack|office|word|excel|powerpoint|access|outlook|onenote|microsoft 365|microsoft visual|microsoft \.net|microsoft update|sdk|jdk|jre|java|python|nodejs|node\.js|docker|vmware|virtualbox|wsl|terminal|powershell|clion|pycharm|intellij|jetbrains|android studio|flutter|unity hub|epic games launcher|ea app|origin|ubisoft connect|battle\.net|gog galaxy|steam|telegram|whatsapp|zoom|teams|skype|slack|signal|spotify|itunes|apple|mpv|k-lite|potplayer|foobar|peazip|bandizip|transmission|deluge|internet download manager|jdownloader|filezilla|putty|winscp|anydesk|teamviewer|rustdesk|parsec|moonlight|sunshine|streamlabs|shadowplay|premiere|after effects|photoshop|illustrator|lightroom|canva|gimp|inkscape|blender|maya|3ds max|autocad|revit|fusion 360|solidworks|cura|prusa|bambu|antivirus|malwarebytes|avast|avg|kaspersky|bitdefender|norton|mcafee|eset|sophos|windows defender|surfshark|nordvpn|expressvpn|proton|mullvad|wireguard|openvpn|ccleaner|glary|iobit|revouninstaller|rufus|balenaetcher|ventoy|battery|powercfg|speedtest|razer|logitech|corsair|steelseries|ghub|synapse|icue|armoury crate|dragon center|mystic light|asus|msi|gigabyte|lenovo|dell|hp|supportassistant|touchpad|synaptics|dolby|nahimic|sound blaster)') {{ return }}

            $null = $seen.Add($norm)
            
            $cleanTitle = $title -replace '(?i)[-_]?(win(dows)?\d*|linux|mac|pc|build|free|demo|x64|x86|v?\d+(\.\d+)*)+$', ''
            $cleanTitle = $cleanTitle -replace '(?i)\s*-\s*win\d*$', ''
            $cleanTitle = $cleanTitle -replace '[\._]', ' '
            $cleanTitle = $cleanTitle.Trim()
            $cleanTitle = $cleanTitle -replace '\s+', ' '
            $cleanTitle = $cleanTitle.Trim()
            if ($cleanTitle.Length -gt 2) {{ $cleanTitle = $cleanTitle -replace '[-–—\s]+$', '' }}
            if (-not $cleanTitle) {{ $cleanTitle = $title.Trim() }}

            $script:games += [PSCustomObject]@{{
                id = 'detected_' + [Guid]::NewGuid().ToString('N')
                title = $cleanTitle
                platform = if ($platform) {{ $platform }} else {{ 'pc' }}
                executable_path = $exe
                working_dir = if ($workdir) {{ $workdir }} else {{ [System.IO.Path]::GetDirectoryName($exe) }}
                source = $source
            }}
        }}

        if ($customTarget -and (Test-Path $customTarget)) {{
            Get-ChildItem $customTarget -Recurse -Depth 3 -Filter *.exe -File -ErrorAction SilentlyContinue | Where-Object {{
                $_.Name -notmatch '^(unins\d*|uninstall|setup|crash|redist|vcredist|dxsetup|update|patch|helper|service|installer|log-uploader|ffmpeg|drvinst|unitycrashhandler|chromedriver|nwjc|notification_helper)\.exe$'
            }} | ForEach-Object {{
                $dir = $_.DirectoryName
                $parentName = Split-Path $dir -Leaf
                Add-FoundGame $parentName $_.FullName $dir 'Custom Folder' 'pc'
            }}
        }} else {{
            # 0. RecompLauncher Installed Games (Direct Library Inspection)
            $recompLib = Join-Path $env:APPDATA 'com.recomplauncher.app\library.json'
            if (Test-Path $recompLib) {{
                try {{
                    $rlJson = Get-Content $recompLib -Raw | ConvertFrom-Json
                    if ($rlJson.installed) {{
                        foreach ($prop in $rlJson.installed.PSObject.Properties) {{
                            $g = $prop.Value
                            if ($g.path -and $g.exe) {{
                                $fullExe = Join-Path $g.path $g.exe
                                if (Test-Path $fullExe) {{
                                    $title = if ($g.name) {{ $g.name }} else {{ $prop.Name }}
                                    Add-FoundGame $title $fullExe $g.path 'RecompLauncher' 'recomp'
                                }}
                            }}
                        }}
                    }}
                }} catch {{}}
            }}

            # 1. Steam
            $steamBase = 'C:\Program Files (x86)\Steam'
            $steamFolders = @()
            if (Test-Path $steamBase) {{
                $steamFolders += (Join-Path $steamBase 'steamapps\common')
                $vdf = Join-Path $steamBase 'steamapps\libraryfolders.vdf'
                if (Test-Path $vdf) {{
                    $content = Get-Content $vdf -Raw
                    $matches = [regex]::Matches($content, '"path"\s+"([^"]+)"')
                    foreach ($m in $matches) {{
                        $p = $m.Groups[1].Value.Replace('\\', '\')
                        $c = Join-Path $p 'steamapps\common'
                        if ($c -notin $steamFolders -and (Test-Path $c)) {{
                            $steamFolders += $c
                        }}
                    }}
                }}
            }}

            foreach ($sDir in $steamFolders) {{
                if (Test-Path $sDir) {{
                    Get-ChildItem $sDir -Directory -ErrorAction SilentlyContinue | ForEach-Object {{
                        if ($_.Name -notmatch 'wallpaper_engine|steamworks|steamvr') {{
                            $exes = Get-ChildItem $_.FullName -Filter *.exe -File -ErrorAction SilentlyContinue | Where-Object {{ $_.Name -notmatch 'uninstall|setup|crash|redist|installer|unins\d*' }}
                            $goodExes = $exes | Where-Object {{ $_.Name -notmatch '^(chromedriver|nwjc|notification_helper|ffmpeg|crash|report)\.exe$' }}
                            $chosen = if ($goodExes.Count -gt 0) {{ $goodExes[0] }} elseif ($exes.Count -gt 0) {{ $exes[0] }} else {{ $null }}
                            if ($chosen) {{
                                Add-FoundGame $_.Name $chosen.FullName $_.FullName 'Steam' 'pc'
                            }}
                        }}
                    }}
                }}
            }}

            # 2. Epic Games
            $epicManifests = 'C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests'
            if (Test-Path $epicManifests) {{
                Get-ChildItem $epicManifests -Filter *.item -File -ErrorAction SilentlyContinue | ForEach-Object {{
                    try {{
                        $raw = Get-Content $_.FullName -Raw | ConvertFrom-Json
                        if ($raw.DisplayName -and $raw.InstallLocation -and $raw.LaunchExecutable) {{
                            $exe = Join-Path $raw.InstallLocation $raw.LaunchExecutable
                            Add-FoundGame $raw.DisplayName $exe $raw.InstallLocation 'Epic Games' 'pc'
                        }}
                    }} catch {{}}
                }}
            }}

            # 3. All drives and common game folders (Deep scan up to 4 levels)
            function Find-GameExecutable($dir, $depth = 0) {{
                if ($depth -gt 3 -or -not (Test-Path $dir)) {{ return $null }}
                $files = Get-ChildItem $dir -File -ErrorAction SilentlyContinue
                $exes = $files | Where-Object {{ 
                    $_.Extension -eq '.exe' -and $_.Name -notmatch '(?i)^(unins\d*|uninstall|crash|report|crs-|redist|vcredist|dxsetup|update|patch|helper|service|installer|log-uploader|ffmpeg|drvinst|unitycrash|chromedriver|nwjc|notification_helper|easyanticheat|battleye|cleaner|firewallhelper|vc_redist|epicwebhelper|eosauth)'
                }}
                if ($exes.Count -gt 0) {{
                    $dirName = Split-Path $dir -Leaf
                    $matching = $exes | Where-Object {{ $_.BaseName -like "*$dirName*" -or $dirName -like "*$($_.BaseName)*" }}
                    if ($matching.Count -gt 0) {{ return $matching[0].FullName }}
                    return $exes[0].FullName
                }}
                $subDirs = Get-ChildItem $dir -Directory -ErrorAction SilentlyContinue | Where-Object {{
                    $_.Name -notmatch '(?i)^(\.|\$|windows|appdata|temp|_commonredist|commonredist|directx|support|battleye|sentinel|cleaner)'
                }}
                foreach ($sub in $subDirs) {{
                    $found = Find-GameExecutable $sub.FullName ($depth + 1)
                    if ($found) {{ return $found }}
                }}
                return $null
            }}

            $drives = Get-PSDrive -PSProvider FileSystem | Select-Object -ExpandProperty Root
            $foldersToScan = @('Games', 'Jogos', 'ZG', 'HydraGames', 'XboxGames', 'Riot Games', 'RecompLauncher\Games', 'Ubisoft\Ubisoft Game Launcher\games', 'Program Files\Epic Games', 'Program Files\GOG Galaxy\Games', 'Program Files (x86)\GOG Galaxy\Games')

            foreach ($d in $drives) {{
                foreach ($sub in $foldersToScan) {{
                    $target = Join-Path $d $sub
                    if (Test-Path $target) {{
                        Get-ChildItem $target -Directory -ErrorAction SilentlyContinue | ForEach-Object {{
                            $gDir = $_.FullName
                            $gName = $_.Name
                            if ($gName -match '(?i)^(nintendo switch|playstation|recompilations|emulators|games|hydragames|epicgames|ubisoft)$') {{
                                Get-ChildItem $gDir -Directory -ErrorAction SilentlyContinue | ForEach-Object {{
                                    $subGName = $_.Name
                                    $exe = Find-GameExecutable $_.FullName
                                    if ($exe) {{
                                        $plat = if ($gName -match '(?i)recomp|switch|playstation' -or $sub -match '(?i)recomp') {{ 'recomp' }} else {{ 'pc' }}
                                        Add-FoundGame $subGName $exe (Split-Path $exe) $sub $plat
                                    }}
                                }}
                            }} else {{
                                $exe = Find-GameExecutable $gDir
                                if ($exe) {{
                                    $plat = if ($sub -match '(?i)recomp') {{ 'recomp' }} else {{ 'pc' }}
                                    Add-FoundGame $gName $exe (Split-Path $exe) $sub $plat
                                }}
                            }}
                        }}
                    }}
                }}
            }}

            # 4. Windows Registry
            $regPaths = @(
                'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
                'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
                'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
            )
            $excludePatterns = '(?i)(7-zip|winrar|vlc|media player|bittorrent|utorrent|qbittorrent|brave|chrome|firefox|edge|opera|browser|cpuid|crystaldisk|hwinfo|aida64|cpu-z|gpu-z|furmark|msi afterburner|rivatuner|rtss|core temp|benchmark|firealpaca|vanguard|localsend|radmin|filmora|minitool|wallpaper_engine|antigravity|notepad|git|visual studio|code|obs studio|discord|wand|stoat|gemini|medal|nvidia|geforce|driver|bluetooth|realtek|intel|amd|radeon|runtime|redistributable|update|service pack|office|word|excel|powerpoint|access|outlook|onenote|microsoft 365|microsoft visual|microsoft \.net|microsoft update|sdk|jdk|jre|java|python|nodejs|node\.js|docker|vmware|virtualbox|wsl|terminal|powershell|clion|pycharm|intellij|jetbrains|android studio|flutter|unity hub|epic games launcher|ea app|origin|ubisoft connect|battle\.net|gog galaxy|steam|telegram|whatsapp|zoom|teams|skype|slack|signal|spotify|itunes|apple|mpv|k-lite|potplayer|foobar|peazip|bandizip|transmission|deluge|internet download manager|jdownloader|filezilla|putty|winscp|anydesk|teamviewer|rustdesk|parsec|moonlight|sunshine|streamlabs|shadowplay|premiere|after effects|photoshop|illustrator|lightroom|canva|gimp|inkscape|blender|maya|3ds max|autocad|revit|fusion 360|solidworks|cura|prusa|bambu|antivirus|malwarebytes|avast|avg|kaspersky|bitdefender|norton|mcafee|eset|sophos|windows defender|surfshark|nordvpn|expressvpn|proton|mullvad|wireguard|openvpn|ccleaner|glary|iobit|revouninstaller|rufus|balenaetcher|ventoy|battery|powercfg|speedtest|razer|logitech|corsair|steelseries|ghub|synapse|icue|armoury crate|dragon center|mystic light|asus|msi|gigabyte|lenovo|dell|hp|supportassistant|touchpad|synaptics|dolby|nahimic|sound blaster)'

            Get-ItemProperty $regPaths -ErrorAction SilentlyContinue | Where-Object {{
                $_.DisplayName -and $_.InstallLocation -and (Test-Path $_.InstallLocation) -and
                (-not $_.SystemComponent) -and ($_.SystemComponent -ne 1) -and
                (-not $_.ParentKeyName) -and
                ($_.Publisher -notmatch '(?i)Microsoft|Adobe|Google|Oracle|Intel|Realtek|NVIDIA|Advanced Micro Devices|Dell|HP|Lenovo|ASUS|Corsair|Logitech|Razer') -and
                ($_.DisplayName -notmatch $excludePatterns) -and
                ($_.InstallLocation -notmatch '(?i)\\(Windows|Common Files|System32|SysWOW64)\\')
            }} | ForEach-Object {{
                $loc = $_.InstallLocation
                $disp = $_.DisplayName
                $exeFound = $null
                if ($_.DisplayIcon -and $_.DisplayIcon.EndsWith('.exe') -and (Test-Path $_.DisplayIcon)) {{
                    $exeFound = $_.DisplayIcon
                }} elseif (Test-Path $loc) {{
                    $cand = Get-ChildItem $loc -Filter *.exe -File -ErrorAction SilentlyContinue | Where-Object {{ $_.Name -notmatch 'uninstall|setup|crash|redist|installer|unins\d*' }}
                    $candGood = $cand | Where-Object {{ $_.Name -notmatch '^(chromedriver|nwjc|notification_helper|ffmpeg|crash|report)\.exe$' }}
                    if ($candGood.Count -gt 0) {{
                        $exeFound = $candGood[0].FullName
                    }} elseif ($cand.Count -gt 0) {{
                        $exeFound = $cand[0].FullName
                    }}
                }}
                if ($exeFound) {{
                    Add-FoundGame $disp $exeFound $loc 'Windows' 'pc'
                }}
            }}
        }}

        $games | ConvertTo-Json -Compress
        "#);

        let mut cmd = Command::new("powershell");
        cmd.args(["-NoProfile", "-Command", &script]);
        cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
        let output = cmd.output().map_err(|e| format!("Scan error: {}", e))?;
        let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
        if stdout.is_empty() {
            Ok(Vec::new())
        } else {
            let parsed: Result<Vec<DetectedGame>, _> = serde_json::from_str(&stdout);
            match parsed {
                Ok(list) => Ok(list),
                Err(_) => {
                    if let Ok(single) = serde_json::from_str::<DetectedGame>(&stdout) {
                        Ok(vec![single])
                    } else {
                        Ok(Vec::new())
                    }
                }
            }
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(Vec::new())
    }
}

// Timestamp ISO simples sem dependência externa
fn chrono_lite_iso() -> String {
    use std::time::SystemTime;
    let now = SystemTime::now();
    let duration = now
        .duration_since(SystemTime::UNIX_EPOCH)
        .unwrap_or_default();
    let secs = duration.as_secs();

    let sec = secs % 60;
    let total_mins = secs / 60;
    let min = total_mins % 60;
    let total_hours = total_mins / 60;
    let hour = total_hours % 24;
    let mut days = (total_hours / 24) as i64;

    days += 719468;
    let era = if days >= 0 { days } else { days - 146096 } / 146097;
    let doe = (days - era * 146097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };

    format!("{y:04}-{m:02}-{d:02}T{hour:02}:{min:02}:{sec:02}Z")
}

#[tauri::command]
fn app_minimize(window: tauri::Window) {
    let _ = window.minimize();
}

#[tauri::command]
fn app_start_dragging(window: tauri::Window) {
    let _ = window.start_dragging();
}

#[tauri::command]
fn app_toggle_maximize(window: tauri::Window) {
    if let Ok(is_max) = window.is_maximized() {
        if is_max {
            let _ = window.unmaximize();
        } else {
            let _ = window.maximize();
        }
    }
}

#[tauri::command]
fn app_set_fullscreen(window: tauri::Window, fullscreen: bool) {
    let _ = window.set_fullscreen(fullscreen);
}

static SPAWNED_BACKEND_PID: Mutex<Option<u32>> = Mutex::new(None);

fn ensure_backend_server() {
    use std::net::TcpStream;
    use std::time::{Duration, Instant};

    // Check if port 3000 is already active
    let is_running = TcpStream::connect_timeout(
        &"127.0.0.1:3000".parse().unwrap(),
        Duration::from_millis(300),
    )
    .is_ok();

    if !is_running {
        let mut candidates = Vec::new();

        if let Ok(exe) = std::env::current_exe() {
            if let Some(exe_dir) = exe.parent() {
                candidates.push(exe_dir.join("server.js"));
                candidates.push(exe_dir.join("resources").join("server.js"));
                candidates.push(exe_dir.join("../resources").join("server.js"));
                candidates.push(exe_dir.join("../../server.js"));
                candidates.push(exe_dir.join("../../../server.js"));
            }
        }
        if let Ok(cwd) = std::env::current_dir() {
            candidates.push(cwd.join("server.js"));
            candidates.push(cwd.join("../server.js"));
        }

        let mut found_dir = None;
        let mut found_script = None;

        for candidate in candidates {
            if candidate.exists() {
                found_dir = candidate.parent().map(|p| p.to_path_buf());
                found_script = Some(candidate);
                break;
            }
        }

        if let (Some(dir), Some(script)) = (found_dir, found_script) {
            let node_cmd = {
                #[cfg(target_os = "windows")]
                {
                    const CREATE_NO_WINDOW: u32 = 0x08000000;
                    if Command::new("node").arg("-v").creation_flags(CREATE_NO_WINDOW).output().is_ok() {
                        "node".to_string()
                    } else {
                        let mut resolved = "node".to_string();
                        for candidate_node in [
                            r"C:\Program Files\nodejs\node.exe",
                            r"C:\Program Files (x86)\nodejs\node.exe",
                        ] {
                            if Path::new(candidate_node).exists() {
                                resolved = candidate_node.to_string();
                                break;
                            }
                        }
                        resolved
                    }
                }
                #[cfg(not(target_os = "windows"))]
                {
                    if Command::new("node").arg("-v").output().is_ok() {
                        "node".to_string()
                    } else {
                        "node".to_string()
                    }
                }
            };

            #[cfg(target_os = "windows")]
            {
                const CREATE_NO_WINDOW: u32 = 0x08000000;
                let res = Command::new(&node_cmd)
                    .arg(&script)
                    .current_dir(&dir)
                    .stdin(std::process::Stdio::null())
                    .stdout(std::process::Stdio::null())
                    .stderr(std::process::Stdio::null())
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn();

                match res {
                    Ok(child) => {
                        if let Ok(mut lock) = SPAWNED_BACKEND_PID.lock() {
                            *lock = Some(child.id());
                        }
                    }
                    Err(e) => {
                        eprintln!("[AZMEUS] Falha ao iniciar Node backend ({}): {}", node_cmd, e);
                    }
                }
            }
            #[cfg(not(target_os = "windows"))]
            {
                let res = Command::new(&node_cmd)
                    .arg(&script)
                    .current_dir(&dir)
                    .stdin(std::process::Stdio::null())
                    .stdout(std::process::Stdio::null())
                    .stderr(std::process::Stdio::null())
                    .spawn();

                match res {
                    Ok(child) => {
                        if let Ok(mut lock) = SPAWNED_BACKEND_PID.lock() {
                            *lock = Some(child.id());
                        }
                    }
                    Err(e) => {
                        eprintln!("[AZMEUS] Falha ao iniciar Node backend ({}): {}", node_cmd, e);
                    }
                }
            }

            // Wait up to 10 seconds for port 3000 to accept connections
            let start = Instant::now();
            while start.elapsed() < Duration::from_secs(10) {
                if TcpStream::connect_timeout(
                    &"127.0.0.1:3000".parse().unwrap(),
                    Duration::from_millis(150),
                )
                .is_ok()
                {
                    break;
                }
                std::thread::sleep(Duration::from_millis(150));
            }
        }
    }
}

fn terminate_spawned_backend() {
    if let Ok(mut lock) = SPAWNED_BACKEND_PID.lock() {
        if let Some(pid) = lock.take() {
            #[cfg(target_os = "windows")]
            {
                const CREATE_NO_WINDOW: u32 = 0x08000000;
                let _ = Command::new("taskkill")
                    .args(["/PID", &pid.to_string(), "/F", "/T"])
                    .creation_flags(CREATE_NO_WINDOW)
                    .output();
            }
            #[cfg(not(target_os = "windows"))]
            {
                let _ = Command::new("kill")
                    .args(["-9", &pid.to_string()])
                    .output();
            }
        }
    }
}

static COMPANION_MODE_ENABLED: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
static COMPANION_HIBERNATED: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
static LAST_WEBVIEW_URL: std::sync::OnceLock<Mutex<Option<String>>> = std::sync::OnceLock::new();

fn hibernate_to_companion(app_handle: &tauri::AppHandle) {
    if let Some(win) = app_handle.get_webview_window("main") {
        if let Ok(cur_url) = win.url() {
            let s = cur_url.to_string();
            if s != "about:blank" {
                let lock_ref = LAST_WEBVIEW_URL.get_or_init(|| Mutex::new(None));
                if let Ok(mut lock) = lock_ref.lock() {
                    *lock = Some(s);
                }
            }
        }
        COMPANION_HIBERNATED.store(true, std::sync::atomic::Ordering::Relaxed);
        let _ = win.eval("window.location.replace('about:blank')");
        let _ = win.hide();
    }
    if let Some(tray) = app_handle.tray_by_id("azmeus_tray") {
        let _ = tray.set_tooltip(Some("AZMEUS Companion"));
    }
}

fn restore_from_companion(app_handle: &tauri::AppHandle) {
    if let Some(win) = app_handle.get_webview_window("main") {
        if COMPANION_HIBERNATED.swap(false, std::sync::atomic::Ordering::Relaxed) {
            let target_url = LAST_WEBVIEW_URL
                .get()
                .and_then(|m| m.lock().ok())
                .and_then(|g| g.clone())
                .unwrap_or_else(|| "http://tauri.localhost/".to_string());
            let _ = win.eval(&format!("window.location.replace({})", serde_json::to_string(&target_url).unwrap_or_else(|_| "\"http://tauri.localhost/\"".to_string())));
        }
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

#[tauri::command]
fn set_companion_mode(app_handle: tauri::AppHandle, enabled: bool) {
    COMPANION_MODE_ENABLED.store(enabled, std::sync::atomic::Ordering::Relaxed);
    if let Some(tray) = app_handle.tray_by_id("azmeus_tray") {
        let tip = if enabled { "AZMEUS Companion" } else { "AZMEUS Gaming Vault & Launcher" };
        let _ = tray.set_tooltip(Some(tip));
    }
}

#[tauri::command]
fn app_close(app_handle: tauri::AppHandle, window: tauri::Window) {
    if COMPANION_MODE_ENABLED.load(std::sync::atomic::Ordering::Relaxed) {
        hibernate_to_companion(&app_handle);
    } else {
        terminate_spawned_backend();
        let _ = window.close();
    }
}

fn percent_encode_query(input: &str) -> String {
    let mut out = String::with_capacity(input.len() * 2);
    for b in input.as_bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(*b as char),
            b' ' => out.push_str("%20"),
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

#[tauri::command]
async fn fetch_game_cover(title: String, api_key: Option<String>) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let trimmed = title.trim();
        if trimmed.is_empty() {
            return Ok(None);
        }
        let client = reqwest::blocking::Client::builder()
            .timeout(Duration::from_secs(8))
            .user_agent("AZMEUS/1.0")
            .build()
            .map_err(|e| e.to_string())?;

        if let Some(key) = api_key.filter(|k| !k.trim().is_empty()) {
            let search_url = format!(
                "https://www.steamgriddb.com/api/v2/search/autocomplete/{}",
                percent_encode_query(trimmed)
            );
            if let Ok(resp) = client
                .get(&search_url)
                .header(reqwest::header::AUTHORIZATION, format!("Bearer {}", key.trim()))
                .send()
            {
                if resp.status().is_success() {
                    if let Ok(body) = resp.text() {
                        if let Ok(json) = serde_json::from_str::<serde_json::Value>(&body) {
                            if let Some(id) = json["data"].as_array().and_then(|a| a.first()).and_then(|g| g["id"].as_u64()) {
                                let grid_url = format!("https://www.steamgriddb.com/api/v2/grids/game/{}?dimensions=600x900,460x215", id);
                                if let Ok(g_resp) = client
                                    .get(&grid_url)
                                    .header(reqwest::header::AUTHORIZATION, format!("Bearer {}", key.trim()))
                                    .send()
                                {
                                    if let Ok(g_body) = g_resp.text() {
                                        if let Ok(g_json) = serde_json::from_str::<serde_json::Value>(&g_body) {
                                            if let Some(url) = g_json["data"].as_array().and_then(|a| a.first()).and_then(|u| u["url"].as_str()) {
                                                return Ok(Some(url.to_string()));
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Fallback para Steam Store Search API
        let steam_url = format!(
            "https://store.steampowered.com/api/storesearch/?term={}&l=english&cc=US",
            percent_encode_query(trimmed)
        );
        if let Ok(resp) = client.get(&steam_url).send() {
            if resp.status().is_success() {
                if let Ok(body) = resp.text() {
                    if let Ok(json) = serde_json::from_str::<serde_json::Value>(&body) {
                        if let Some(app_id) = json["items"].as_array().and_then(|a| a.first()).and_then(|it| it["id"].as_u64()) {
                            return Ok(Some(format!("https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/{}/library_600x900.jpg", app_id)));
                        }
                    }
                }
            }
        }
        Ok(None)
    })
    .await
    .map_err(|e| format!("Erro na thread de busca de capa: {}", e))?
}

#[tauri::command]
fn app_is_maximized(window: tauri::Window) -> bool {
    window.is_maximized().unwrap_or(false)
}

#[tauri::command]
fn app_hide_to_tray(window: tauri::Window) {
    let _ = window.hide();
}

#[tauri::command]
fn app_show_from_tray(window: tauri::Window) {
    let _ = window.show();
    let _ = window.unminimize();
    let _ = window.set_focus();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
#[tauri::command]
fn get_windows_startup() -> bool {
    #[cfg(target_os = "windows")]
    {
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let out = Command::new("reg")
            .args(["query", r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run", "/v", "AZMEUS"])
            .creation_flags(CREATE_NO_WINDOW)
            .output();
        if let Ok(res) = out {
            return res.status.success();
        }
    }
    false
}

#[tauri::command]
fn set_windows_startup(enabled: bool) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        if enabled {
            let exe = std::env::current_exe().map_err(|e| e.to_string())?;
            let exe_val = format!("\"{}\"", exe.to_string_lossy());
            let status = Command::new("reg")
                .args([
                    "add",
                    r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                    "/v",
                    "AZMEUS",
                    "/t",
                    "REG_SZ",
                    "/d",
                    &exe_val,
                    "/f",
                ])
                .creation_flags(CREATE_NO_WINDOW)
                .status()
                .map_err(|e| e.to_string())?;
            if !status.success() {
                return Err("Falha ao registar arranque no Windows".to_string());
            }
            return Ok(true);
        } else {
            let _ = Command::new("reg")
                .args([
                    "delete",
                    r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                    "/v",
                    "AZMEUS",
                    "/f",
                ])
                .creation_flags(CREATE_NO_WINDOW)
                .status();
            return Ok(false);
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = enabled;
        Ok(false)
    }
}

pub fn run() {
    #[cfg(target_os = "windows")]
    unsafe {
        #[link(name = "user32")]
        extern "system" {
            fn DisableProcessWindowsGhosting();
        }
        DisableProcessWindowsGhosting();
    }

    ensure_backend_server();

    let state = AppState {
        sessions: Arc::new(Mutex::new(HashMap::new())),
        downloads: Arc::new(Mutex::new(HashMap::new())),
    };

    tauri::Builder::default()
        .manage(state)
        .plugin(
            tauri_plugin_log::Builder::default()
                .level(log::LevelFilter::Info)
                .build(),
        )
        .setup(|app| {
            use tauri::menu::{Menu, MenuItem};
            use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

            let show_item = MenuItem::with_id(app, "tray_show", "Abrir AZMEUS", true, None::<&str>)?;
            let hide_item = MenuItem::with_id(app, "tray_hide", "Ocultar (AZMEUS Companion)", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "tray_quit", "Sair Completamente", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &hide_item, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::with_id("azmeus_tray")
                .menu(&menu)
                .tooltip(if COMPANION_MODE_ENABLED.load(std::sync::atomic::Ordering::Relaxed) { "AZMEUS Companion" } else { "AZMEUS Gaming Vault & Launcher" })
                .on_menu_event(|app_handle, event| {
                    match event.id.as_ref() {
                        "tray_show" => {
                            restore_from_companion(app_handle);
                        }
                        "tray_hide" => {
                            hibernate_to_companion(app_handle);
                        }
                        "tray_quit" => {
                            terminate_spawned_backend();
                            app_handle.exit(0);
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        restore_from_companion(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            let _ = tray_builder.build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            match event {
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    if COMPANION_MODE_ENABLED.load(std::sync::atomic::Ordering::Relaxed) {
                        api.prevent_close();
                        hibernate_to_companion(window.app_handle());
                    }
                }
                tauri::WindowEvent::Destroyed => {
                    terminate_spawned_backend();
                }
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_library,
            save_installation,
            delete_installation,
            launch_game,
            kill_game,
            get_running_games,
            open_folder,
            start_download,
            pause_download,
            resume_download,
            cancel_download,
            get_active_downloads,
            extract_archive,
            pick_file,
            pick_directory,
            scan_installed_games,
            app_minimize,
            app_start_dragging,
            app_toggle_maximize,
            app_set_fullscreen,
            app_close,
            app_is_maximized,
            app_hide_to_tray,
            app_show_from_tray,
            app_open_url,
            fetch_game_cover,
            get_windows_startup,
            set_windows_startup,
            set_companion_mode
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|_app_handle, event| {
            if let tauri::RunEvent::Exit = event {
                if let Ok(mut lock) = SPAWNED_BACKEND_PID.lock() {
                    if let Some(pid) = lock.take() {
                        #[cfg(target_os = "windows")]
                        {
                            const CREATE_NO_WINDOW: u32 = 0x08000000;
                            let _ = Command::new("taskkill")
                                .args(["/F", "/T", "/PID", &pid.to_string()])
                                .creation_flags(CREATE_NO_WINDOW)
                                .output();
                        }
                        #[cfg(not(target_os = "windows"))]
                        {
                            let _ = Command::new("kill").arg("-9").arg(pid.to_string()).output();
                        }
                    }
                }
            }
        });
}