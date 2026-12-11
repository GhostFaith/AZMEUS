use chrono::Utc;
use serde::Serialize;
use std::collections::VecDeque;
use std::fs::OpenOptions;
use std::io::Write;
use std::path::PathBuf;
use std::sync::Mutex;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LogEntry {
    pub timestamp: String,
    pub level: String,
    pub module: String,
    pub message: String,
}

pub struct AppLogger {
    buffer: Mutex<VecDeque<LogEntry>>,
    log_file: PathBuf,
}

impl AppLogger {
    pub fn new(logs_dir: &std::path::Path) -> Self {
        let _ = std::fs::create_dir_all(logs_dir);
        let log_file = logs_dir.join("azmeus.log");
        Self {
            buffer: Mutex::new(VecDeque::with_capacity(500)),
            log_file,
        }
    }

    pub fn log(&self, level: &str, module: &str, message: impl Into<String>) {
        let msg = message.into();
        let entry = LogEntry {
            timestamp: Utc::now().to_rfc3339(),
            level: level.to_string(),
            module: module.to_string(),
            message: msg.clone(),
        };

        if let Ok(mut buf) = self.buffer.lock() {
            if buf.len() >= 500 {
                buf.pop_front();
            }
            buf.push_back(entry.clone());
        }

        if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(&self.log_file) {
            let _ = writeln!(file, "[{}] [{}] [{}] {}", entry.timestamp, entry.level, entry.module, msg);
        }
    }

    pub fn info(&self, module: &str, message: impl Into<String>) {
        self.log("INFO", module, message);
    }

    pub fn warn(&self, module: &str, message: impl Into<String>) {
        self.log("WARN", module, message);
    }

    pub fn error(&self, module: &str, message: impl Into<String>) {
        self.log("ERROR", module, message);
    }

    pub fn recent(&self, limit: usize) -> Vec<LogEntry> {
        let Ok(buf) = self.buffer.lock() else {
            return Vec::new();
        };
        let n = limit.min(buf.len());
        buf.iter().rev().take(n).cloned().collect()
    }
}
