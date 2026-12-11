use crate::error::{AppError, AppResult};
use crate::paths::{AppPaths, validate_safe_user_path};
use serde::Serialize;
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};

const PKG_MAGIC: u32 = 0x7F43_4E54;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PkgInspectResult {
    pub success: bool,
    pub content_id: String,
    pub content_type: u32,
    pub entry_count: u32,
    pub pkg_size: u64,
    pub has_user_keys: bool,
}

pub fn inspect_pkg_file(paths: &AppPaths, pkg_path: &str) -> AppResult<PkgInspectResult> {
    let p = validate_safe_user_path(pkg_path)?;
    if !p.exists() || !p.is_file() {
        return Err(AppError::NotFound("PKG file not found".into()));
    }
    let meta = std::fs::metadata(&p)?;
    let mut f = File::open(&p)?;
    let mut header = [0u8; 0x100];
    f.read_exact(&mut header).map_err(|e| AppError::Archive(format!("Header read failed: {}", e)))?;

    let magic = u32::from_be_bytes([header[0], header[1], header[2], header[3]]);
    if magic != PKG_MAGIC {
        return Err(AppError::Validation("Not a valid PS4 PKG file (invalid magic)".into()));
    }

    let content_type = u32::from_be_bytes([header[0x04], header[0x05], header[0x06], header[0x07]]);
    let entry_count = u32::from_be_bytes([header[0x10], header[0x11], header[0x12], header[0x13]]);

    f.seek(SeekFrom::Start(0x40))?;
    let mut cid_buf = [0u8; 36];
    f.read_exact(&mut cid_buf)?;
    let content_id = String::from_utf8_lossy(&cid_buf)
        .trim_end_matches('\0')
        .to_string();

    let has_user_keys = paths.pkg_keys_path.exists();

    Ok(PkgInspectResult {
        success: true,
        content_id,
        content_type,
        entry_count,
        pkg_size: meta.len(),
        has_user_keys,
    })
}
