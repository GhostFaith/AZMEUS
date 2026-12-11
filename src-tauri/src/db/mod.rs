pub mod migrations;

use crate::config::copy_legacy_file_if_missing;
use crate::error::AppResult;
use crate::logging::AppLogger;
use crate::paths::AppPaths;
use rusqlite::{Connection, OptionalExtension, params};
use std::sync::{Arc, Mutex};

#[derive(Clone)]
pub struct Database {
    conn: Arc<Mutex<Connection>>,
}

impl Database {
    pub fn open(paths: &AppPaths, logger: &AppLogger) -> AppResult<Self> {
        if let Some(parent) = paths.db_path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let conn = Connection::open(&paths.db_path)?;
        conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA foreign_keys = ON;
            PRAGMA temp_store = MEMORY;
            PRAGMA cache_size = -16000;
            ",
        )?;

        let db = Self {
            conn: Arc::new(Mutex::new(conn)),
        };

        db.with_conn(|c| migrations::run_schema_migrations(c))?;

        // Copy auxiliary config files to %APPDATA%\AZMEUS if missing
        copy_legacy_file_if_missing(paths, "cloud_accounts.json", &paths.cloud_accounts_path);
        copy_legacy_file_if_missing(paths, "oauth_config.json", &paths.oauth_config_path);
        copy_legacy_file_if_missing(paths, "pkg_keys.json", &paths.pkg_keys_path);

        // One-time safe import of legacy root JSON files into SQLite
        let already_migrated = db
            .get_metadata("migrated_legacy_json_v1")?
            .as_deref()
            == Some("1");

        if !already_migrated {
            if let Some(legacy) = &paths.legacy_root {
                logger.info("db", format!("Migrating legacy JSON data from {}", legacy.display()));
                db.with_conn(|c| migrations::import_legacy_json(c, legacy, paths, logger))?;
            }
            db.set_metadata("migrated_legacy_json_v1", "1")?;
        }

        Ok(db)
    }

    pub fn with_conn<F, T>(&self, f: F) -> AppResult<T>
    where
        F: FnOnce(&mut Connection) -> AppResult<T>,
    {
        let mut guard = self
            .conn
            .lock()
            .map_err(|_| crate::error::AppError::Internal("Database mutex poisoned".into()))?;
        f(&mut guard)
    }

    pub fn get_metadata(&self, key: &str) -> AppResult<Option<String>> {
        self.with_conn(|c| {
            let val = c
                .query_row(
                    "SELECT value FROM app_metadata WHERE key = ?1",
                    params![key],
                    |row| row.get::<_, String>(0),
                )
                .optional()?;
            Ok(val)
        })
    }

    pub fn set_metadata(&self, key: &str, value: &str) -> AppResult<()> {
        self.with_conn(|c| {
            c.execute(
                "INSERT INTO app_metadata (key, value) VALUES (?1, ?2)
                 ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                params![key, value],
            )?;
            Ok(())
        })
    }
}
