use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use tauri::State;

use crate::db::{err, DbState};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub theme: String,
    pub updated_at: Option<String>,
}

fn read_value(conn: &Connection, sql: &str) -> Result<Option<String>, String> {
    conn.query_row(sql, [], |r| r.get(0)).optional().map_err(err)
}

fn load_config(conn: &Connection) -> Result<AppConfig, String> {
    let theme = read_value(conn, "SELECT value FROM app_config WHERE key = 'theme'")?
        .unwrap_or_else(|| "dark".to_string());
    let updated_at = read_value(conn, "SELECT value FROM app_config WHERE key = 'theme_updated_at'")?;
    Ok(AppConfig { theme, updated_at })
}

#[tauri::command]
pub fn get_config(db: State<DbState>) -> Result<AppConfig, String> {
    let conn = db.conn()?;
    load_config(&conn)
}

#[tauri::command]
pub fn set_theme(db: State<DbState>, theme: String) -> Result<AppConfig, String> {
    let theme = if theme == "light" { "light" } else { "dark" };
    let conn = db.conn()?;
    conn.execute(
        "INSERT INTO app_config (key, value) VALUES ('theme', ?1)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![theme],
    )
    .map_err(err)?;
    conn.execute(
        "INSERT INTO app_config (key, value) VALUES ('theme_updated_at', ?1)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![chrono::Utc::now().to_rfc3339()],
    )
    .map_err(err)?;
    load_config(&conn)
}
