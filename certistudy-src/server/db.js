import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

/** Versión actual del esquema (PRAGMA user_version). */
const SCHEMA_VERSION = 5;

/** Error con mensaje para mostrar al usuario (se devuelve como 400). */
export class AppError extends Error {}

const SCHEMA = `
    -- Tabla genérica de configuración clave/valor (tema, y cualquier
    -- otra preferencia de la app).
    CREATE TABLE IF NOT EXISTS app_config (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );

    -- ── Banco de preguntas (importado por el usuario — ver questions.js) ──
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
        -- exportar (no se incluye en el JSON).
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
`;

function columnType(db, table, column) {
  const col = db.prepare(`PRAGMA table_info(${table})`).all().find((c) => c.name === column);
  return col ? col.type.toUpperCase() : null;
}

function migrate(db) {
  const version = db.pragma("user_version", { simple: true });

  if (version === 0) {
    // Bases creadas antes de versionar el esquema guardaban el progreso
    // en tablas con otra forma; se descartan y se recrean abajo.
    db.exec(`
      DROP TABLE IF EXISTS question_overrides;
      DROP TABLE IF EXISTS question_stats;
    `);
  }

  db.exec(SCHEMA);

  // respuestas.drag: primero no existía, luego fue INTEGER y ahora es TEXT
  // (para admitir varias posiciones separadas por coma, ej: "2,3").
  const dragType = columnType(db, "respuestas", "drag");
  if (dragType === null) {
    db.exec("ALTER TABLE respuestas ADD COLUMN drag TEXT;");
  } else if (dragType === "INTEGER") {
    db.exec(`
      ALTER TABLE respuestas RENAME COLUMN drag TO drag_old_int;
      ALTER TABLE respuestas ADD COLUMN drag TEXT;
      UPDATE respuestas SET drag = CAST(drag_old_int AS TEXT) WHERE drag_old_int IS NOT NULL;
      ALTER TABLE respuestas DROP COLUMN drag_old_int;
    `);
  }

  if (columnType(db, "preguntas", "oculta") === null) {
    db.exec("ALTER TABLE preguntas ADD COLUMN oculta INTEGER NOT NULL DEFAULT 0;");
  }

  if (version !== SCHEMA_VERSION) db.pragma(`user_version = ${SCHEMA_VERSION}`);
}

export function openDatabase(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new Database(path.join(dataDir, "certistudy.db"));
  db.pragma("foreign_keys = ON");
  db.pragma("journal_mode = WAL");
  migrate(db);
  return db;
}
