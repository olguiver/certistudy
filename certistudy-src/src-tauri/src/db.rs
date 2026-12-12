use std::path::PathBuf;
use std::sync::{Mutex, MutexGuard};

use rusqlite::Connection;

/// Versión actual del esquema (PRAGMA user_version).
const SCHEMA_VERSION: i32 = 5;

pub struct DbState(pub Mutex<Connection>);

impl DbState {
    pub fn conn(&self) -> Result<MutexGuard<'_, Connection>, String> {
        self.0.lock().map_err(|e| e.to_string())
    }
}

/// Convierte cualquier error en String para devolverlo al frontend.
pub fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

/// Carpeta donde está el ejecutable: ahí viven data/ e imagenes/.
pub fn exe_dir() -> Result<PathBuf, String> {
    let exe = std::env::current_exe()
        .map_err(|_| "No se pudo determinar la ruta del ejecutable".to_string())?;
    exe.parent()
        .map(|p| p.to_path_buf())
        .ok_or_else(|| "El ejecutable no tiene una carpeta contenedora".to_string())
}

pub fn init() -> Result<DbState, String> {
    let data_dir = exe_dir()?.join("data");
    std::fs::create_dir_all(&data_dir)
        .map_err(|_| "No se pudo crear la carpeta data/ junto al ejecutable".to_string())?;

    let conn = Connection::open(data_dir.join("certistudy.db")).map_err(err)?;
    conn.execute_batch("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;")
        .map_err(|_| "No se pudieron aplicar los PRAGMA iniciales".to_string())?;

    migrate(&conn)?;
    Ok(DbState(Mutex::new(conn)))
}

const SCHEMA: &str = "
    -- Tabla genérica de configuración clave/valor (tema, y cualquier
    -- otra preferencia de la app). Es la única tabla que trae el
    -- estándar — agrega acá las tablas de TU dominio.
    CREATE TABLE IF NOT EXISTS app_config (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );

    -- ── Banco de preguntas (importado por el usuario — ver questions.rs) ──
    -- Una sola certificación activa a la vez: importar reemplaza todo.
    CREATE TABLE IF NOT EXISTS certification (
        id     INTEGER PRIMARY KEY CHECK (id = 1),
        nombre TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS preguntas (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        tipo          TEXT NOT NULL,
        pregunta      TEXT NOT NULL,
        pregunta_esp  TEXT NOT NULL DEFAULT '',
        url_origen    TEXT NOT NULL DEFAULT '',
        drag_and_drop TEXT NOT NULL DEFAULT '',
        drop_down     TEXT NOT NULL DEFAULT '',
        orden         INTEGER NOT NULL,
        -- Checkbox No mostrar en Edición de preguntas: excluye la
        -- pregunta de Practicar/Simulación/Errores/Difíciles/
        -- Personalizar/Dashboard, pero sigue visible y editable en esa
        -- grilla. No la toca ni importar (siempre entra en 0/visible) ni
        -- exportar (no se incluye en el JSON) — es un ajuste local de
        -- esta instalación de la app.
        oculta        INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_preguntas_orden ON preguntas(orden);

    CREATE TABLE IF NOT EXISTS respuestas (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        pregunta_id     INTEGER NOT NULL REFERENCES preguntas(id) ON DELETE CASCADE,
        orden           INTEGER NOT NULL,
        respuesta       TEXT NOT NULL,
        respuesta_esp   TEXT NOT NULL DEFAULT '',
        drop_down_grupo TEXT NOT NULL DEFAULT '',
        drag            TEXT,
        correcto        INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_respuestas_pregunta ON respuestas(pregunta_id);

    -- ── Progreso de estudio ──
    -- Historial de aciertos/errores por pregunta. Se borra en cascada si la
    -- pregunta se elimina o si se reemplaza el banco completo al importar.
    CREATE TABLE IF NOT EXISTS question_stats (
        question_id INTEGER PRIMARY KEY REFERENCES preguntas(id) ON DELETE CASCADE,
        right       INTEGER NOT NULL DEFAULT 0,
        wrong       INTEGER NOT NULL DEFAULT 0
    );

    -- Una fila por día con el resultado de las respuestas de ese día
    -- (alimenta la racha y la gráfica de precisión).
    CREATE TABLE IF NOT EXISTS study_sessions (
        date    TEXT PRIMARY KEY,
        correct INTEGER NOT NULL DEFAULT 0,
        total   INTEGER NOT NULL DEFAULT 0
    );

    -- Fila única con la racha de días y el objetivo diario.
    CREATE TABLE IF NOT EXISTS study_progress (
        id               INTEGER PRIMARY KEY CHECK (id = 1),
        streak_count     INTEGER NOT NULL DEFAULT 0,
        streak_last_date TEXT,
        goal_date        TEXT,
        goal_answered    INTEGER NOT NULL DEFAULT 0,
        goal_target      INTEGER NOT NULL DEFAULT 20
    );
    INSERT OR IGNORE INTO study_progress (id) VALUES (1);
";

/// Tipo declarado de una columna, o None si no existe.
fn column_type(conn: &Connection, table: &str, column: &str) -> Result<Option<String>, String> {
    let mut stmt = conn
        .prepare(&format!("PRAGMA table_info({table})"))
        .map_err(err)?;
    let mut rows = stmt.query([]).map_err(err)?;
    while let Some(row) = rows.next().map_err(err)? {
        let name: String = row.get(1).map_err(err)?;
        if name == column {
            return Ok(Some(row.get::<_, String>(2).map_err(err)?.to_uppercase()));
        }
    }
    Ok(None)
}

fn migrate(conn: &Connection) -> Result<(), String> {
    let version: i32 = conn
        .query_row("PRAGMA user_version", [], |r| r.get(0))
        .map_err(err)?;

    if version == 0 {
        // Bases creadas antes de versionar el esquema guardaban el progreso
        // en tablas con otra forma; se descartan y se recrean abajo.
        conn.execute_batch(
            "
            DROP TABLE IF EXISTS question_overrides;
            DROP TABLE IF EXISTS question_stats;
            ",
        )
        .map_err(|_| "No se pudo migrar el esquema de la base de datos".to_string())?;
    }

    conn.execute_batch(SCHEMA)
        .map_err(|_| "No se pudo inicializar el esquema de la base de datos".to_string())?;

    // respuestas.drag: primero no existía, luego fue INTEGER y ahora es TEXT
    // (para admitir varias posiciones separadas por coma, ej: "2,3").
    match column_type(conn, "respuestas", "drag")?.as_deref() {
        None => {
            conn.execute_batch("ALTER TABLE respuestas ADD COLUMN drag TEXT;")
                .map_err(|_| "No se pudo agregar la columna drag a la tabla respuestas".to_string())?;
        }
        Some("INTEGER") => {
            conn.execute_batch(
                "
            ALTER TABLE respuestas RENAME COLUMN drag TO drag_old_int;
            ALTER TABLE respuestas ADD COLUMN drag TEXT;
            UPDATE respuestas SET drag = CAST(drag_old_int AS TEXT) WHERE drag_old_int IS NOT NULL;
            ALTER TABLE respuestas DROP COLUMN drag_old_int;
            ",
            )
            .map_err(|_| "No se pudo migrar la columna drag de INTEGER a TEXT".to_string())?;
        }
        Some(_) => {}
    }

    if column_type(conn, "preguntas", "oculta")?.is_none() {
        conn.execute_batch("ALTER TABLE preguntas ADD COLUMN oculta INTEGER NOT NULL DEFAULT 0;")
            .map_err(|_| "No se pudo agregar la columna oculta a la tabla preguntas".to_string())?;
    }

    if version != SCHEMA_VERSION {
        conn.execute_batch(&format!("PRAGMA user_version = {SCHEMA_VERSION};"))
            .map_err(|_| "No se pudo actualizar user_version".to_string())?;
    }
    Ok(())
}
