//! Banco de preguntas. El formato JSON de importación/exportación es:
//!
//! ```json
//! { "Certificacion": "DP-900",
//!   "Preguntas": [ { "Id": 1, "TipoPregunta": "DropDown", "Pregunta": "...",
//!                    "PreguntaEsp": "...", "UrlOrigen": "...", "DragAndDrop": "",
//!                    "DropDown": "... {{drop1}}",
//!                    "Respuestas": [ { "Id": 1, "Respuesta": "...", "RespuestaEsp": "...",
//!                                      "DropDown": "1", "Drag": null, "Correcto": true } ] } ] }
//! ```

use rusqlite::{params, Connection, OptionalExtension, Transaction};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::State;

use crate::db::{err, DbState};

#[derive(Serialize)]
#[serde(rename_all = "PascalCase")]
pub struct Respuesta {
    pub id: i64,
    pub respuesta: String,
    pub respuesta_esp: String,
    pub drop_down: String,
    pub drag: Option<String>,
    pub correcto: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "PascalCase")]
pub struct Pregunta {
    #[serde(rename = "id")]
    pub id: i64,
    pub tipo_pregunta: String,
    pub pregunta: String,
    pub pregunta_esp: String,
    pub url_origen: String,
    pub drag_and_drop: String,
    pub drop_down: String,
    pub respuestas: Vec<Respuesta>,
    pub oculta: bool,
}

#[derive(Serialize)]
pub struct QuestionsBank {
    pub certification: Option<String>,
    pub preguntas: Vec<Pregunta>,
}

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
pub struct RespuestaInput {
    pub respuesta: String,
    #[serde(default)]
    pub respuesta_esp: String,
    #[serde(default)]
    pub drop_down: String,
    #[serde(default)]
    pub drag: Option<String>,
    #[serde(default)]
    pub correcto: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
pub struct PreguntaInput {
    pub tipo_pregunta: String,
    pub pregunta: String,
    #[serde(default)]
    pub pregunta_esp: String,
    #[serde(default)]
    pub url_origen: String,
    #[serde(default)]
    pub drag_and_drop: String,
    #[serde(default)]
    pub drop_down: String,
    #[serde(default)]
    pub respuestas: Vec<RespuestaInput>,
}

// ── Lectura ──

fn load_respuestas(conn: &Connection, pregunta_id: i64) -> Result<Vec<Respuesta>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, respuesta, respuesta_esp, drop_down_grupo, drag, correcto FROM respuestas WHERE pregunta_id = ?1 ORDER BY orden ASC",
        )
        .map_err(err)?;
    let rows = stmt
        .query_map(params![pregunta_id], |r| {
            Ok(Respuesta {
                id: r.get(0)?,
                respuesta: r.get(1)?,
                respuesta_esp: r.get(2)?,
                drop_down: r.get(3)?,
                drag: r.get(4)?,
                correcto: r.get::<_, i64>(5)? != 0,
            })
        })
        .map_err(err)?;
    rows.collect::<Result<Vec<_>, _>>().map_err(err)
}

fn load_pregunta(conn: &Connection, id: i64) -> Result<Pregunta, String> {
    let mut pregunta = conn
        .query_row(
            "SELECT tipo, pregunta, pregunta_esp, url_origen, drag_and_drop, drop_down, oculta FROM preguntas WHERE id = ?1",
            params![id],
            |r| {
                Ok(Pregunta {
                    id,
                    tipo_pregunta: r.get(0)?,
                    pregunta: r.get(1)?,
                    pregunta_esp: r.get(2)?,
                    url_origen: r.get(3)?,
                    drag_and_drop: r.get(4)?,
                    drop_down: r.get(5)?,
                    respuestas: Vec::new(),
                    oculta: r.get::<_, i64>(6)? != 0,
                })
            },
        )
        .optional()
        .map_err(err)?
        .ok_or_else(|| format!("No existe la pregunta {id}."))?;
    pregunta.respuestas = load_respuestas(conn, id)?;
    Ok(pregunta)
}

fn load_bank(conn: &Connection) -> Result<QuestionsBank, String> {
    let certification: Option<String> = conn
        .query_row("SELECT nombre FROM certification WHERE id = 1", [], |r| r.get(0))
        .optional()
        .map_err(err)?;

    let mut stmt = conn
        .prepare(
            "SELECT id, tipo, pregunta, pregunta_esp, url_origen, drag_and_drop, drop_down, oculta FROM preguntas ORDER BY orden ASC",
        )
        .map_err(err)?;
    let mut preguntas = stmt
        .query_map([], |r| {
            Ok(Pregunta {
                id: r.get(0)?,
                tipo_pregunta: r.get(1)?,
                pregunta: r.get(2)?,
                pregunta_esp: r.get(3)?,
                url_origen: r.get(4)?,
                drag_and_drop: r.get(5)?,
                drop_down: r.get(6)?,
                respuestas: Vec::new(),
                oculta: r.get::<_, i64>(7)? != 0,
            })
        })
        .map_err(err)?
        .collect::<Result<Vec<_>, _>>()
        .map_err(err)?;

    for p in &mut preguntas {
        p.respuestas = load_respuestas(conn, p.id)?;
    }
    Ok(QuestionsBank { certification, preguntas })
}

#[tauri::command]
pub fn get_questions_bank(db: State<DbState>) -> Result<QuestionsBank, String> {
    let conn = db.conn()?;
    load_bank(&conn)
}

// ── Escritura ──

fn validate(input: &PreguntaInput) -> Result<(), String> {
    if input.tipo_pregunta.trim().is_empty() {
        return Err("Falta el tipo de pregunta.".into());
    }
    if input.pregunta.trim().is_empty() {
        return Err("El texto de la pregunta no puede estar vacío.".into());
    }
    if input.respuestas.is_empty() {
        return Err("Agrega al menos una respuesta.".into());
    }
    Ok(())
}

fn next_orden(tx: &Transaction) -> Result<i64, String> {
    tx.query_row("SELECT COALESCE(MAX(orden), -1) + 1 FROM preguntas", [], |r| r.get(0))
        .map_err(err)
}

fn insert_respuestas(tx: &Transaction, pregunta_id: i64, respuestas: &[RespuestaInput]) -> Result<(), String> {
    for (orden, r) in respuestas.iter().enumerate() {
        let drag = r.drag.as_deref().map(str::trim).filter(|d| !d.is_empty());
        tx.execute(
            "INSERT INTO respuestas (pregunta_id, orden, respuesta, respuesta_esp, drop_down_grupo, drag, correcto)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                pregunta_id,
                orden as i64,
                r.respuesta,
                r.respuesta_esp,
                r.drop_down,
                drag,
                r.correcto as i64
            ],
        )
        .map_err(err)?;
    }
    Ok(())
}

fn insert_pregunta(tx: &Transaction, input: &PreguntaInput, orden: i64) -> Result<i64, String> {
    tx.execute(
        "INSERT INTO preguntas (tipo, pregunta, pregunta_esp, url_origen, drag_and_drop, drop_down, orden)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![
            input.tipo_pregunta,
            input.pregunta,
            input.pregunta_esp,
            input.url_origen,
            input.drag_and_drop,
            input.drop_down,
            orden
        ],
    )
    .map_err(err)?;
    let id = tx.last_insert_rowid();
    insert_respuestas(tx, id, &input.respuestas)?;
    Ok(id)
}

#[tauri::command]
pub fn create_question(db: State<DbState>, input: PreguntaInput) -> Result<Pregunta, String> {
    validate(&input)?;
    let mut conn = db.conn()?;
    let tx = conn.transaction().map_err(err)?;
    let orden = next_orden(&tx)?;
    let id = insert_pregunta(&tx, &input, orden)?;
    tx.commit().map_err(err)?;
    load_pregunta(&conn, id)
}

/// Reemplaza el contenido de la pregunta y sus respuestas. Conserva el id
/// (y por tanto su historial de aciertos/errores y sus imágenes).
#[tauri::command]
pub fn update_question(db: State<DbState>, id: i64, input: PreguntaInput) -> Result<Pregunta, String> {
    validate(&input)?;
    let mut conn = db.conn()?;
    let tx = conn.transaction().map_err(err)?;
    let changed = tx
        .execute(
            "UPDATE preguntas SET tipo = ?1, pregunta = ?2, pregunta_esp = ?3, url_origen = ?4, drag_and_drop = ?5, drop_down = ?6
             WHERE id = ?7",
            params![
                input.tipo_pregunta,
                input.pregunta,
                input.pregunta_esp,
                input.url_origen,
                input.drag_and_drop,
                input.drop_down,
                id
            ],
        )
        .map_err(err)?;
    if changed == 0 {
        return Err(format!("No existe la pregunta {id}."));
    }
    tx.execute("DELETE FROM respuestas WHERE pregunta_id = ?1", params![id])
        .map_err(err)?;
    insert_respuestas(&tx, id, &input.respuestas)?;
    tx.commit().map_err(err)?;
    load_pregunta(&conn, id)
}

#[tauri::command]
pub fn delete_question(db: State<DbState>, id: i64) -> Result<(), String> {
    let conn = db.conn()?;
    let changed = conn
        .execute("DELETE FROM preguntas WHERE id = ?1", params![id])
        .map_err(err)?;
    if changed == 0 {
        return Err(format!("No existe la pregunta {id}."));
    }
    Ok(())
}

#[tauri::command]
pub fn set_question_oculta(db: State<DbState>, id: i64, oculta: bool) -> Result<(), String> {
    let conn = db.conn()?;
    let changed = conn
        .execute("UPDATE preguntas SET oculta = ?1 WHERE id = ?2", params![oculta as i64, id])
        .map_err(err)?;
    if changed == 0 {
        return Err(format!("No existe la pregunta {id}."));
    }
    Ok(())
}

// ── JSON (importar / exportar / agregar) ──

/// Lee un campo de texto tolerando números (ej. "DropDown": 1).
fn text_field(v: &Value, key: &str) -> String {
    match v.get(key) {
        Some(Value::String(s)) => s.clone(),
        Some(Value::Number(n)) => n.to_string(),
        _ => String::new(),
    }
}

fn bool_field(v: &Value, key: &str) -> bool {
    match v.get(key) {
        Some(Value::Bool(b)) => *b,
        Some(Value::Number(n)) => n.as_i64().unwrap_or(0) != 0,
        Some(Value::String(s)) => s.eq_ignore_ascii_case("true") || s == "1",
        _ => false,
    }
}

/// Convierte una pregunta en formato JSON de CertiStudy. `n` es su posición
/// (1-based) para los mensajes de error. Los campos Id se ignoran.
fn parse_pregunta(v: &Value, n: usize) -> Result<PreguntaInput, String> {
    let tipo = text_field(v, "TipoPregunta");
    if tipo.trim().is_empty() {
        return Err(format!("Pregunta #{n} sin \"TipoPregunta\"."));
    }
    let respuestas = v
        .get("Respuestas")
        .and_then(Value::as_array)
        .filter(|a| !a.is_empty())
        .ok_or_else(|| format!("Pregunta #{n} no tiene respuestas."))?
        .iter()
        .map(|r| {
            let drag = text_field(r, "Drag");
            RespuestaInput {
                respuesta: text_field(r, "Respuesta"),
                respuesta_esp: text_field(r, "RespuestaEsp"),
                drop_down: text_field(r, "DropDown"),
                drag: if drag.is_empty() { None } else { Some(drag) },
                correcto: bool_field(r, "Correcto"),
            }
        })
        .collect();

    Ok(PreguntaInput {
        tipo_pregunta: tipo,
        pregunta: text_field(v, "Pregunta"),
        pregunta_esp: text_field(v, "PreguntaEsp"),
        url_origen: text_field(v, "UrlOrigen"),
        drag_and_drop: text_field(v, "DragAndDrop"),
        drop_down: text_field(v, "DropDown"),
        respuestas,
    })
}

fn parse_all(items: &[Value]) -> Result<Vec<PreguntaInput>, String> {
    items
        .iter()
        .enumerate()
        .map(|(i, v)| parse_pregunta(v, i + 1))
        .collect()
}

/// Importar reemplaza el banco completo (y, en cascada, el historial).
#[tauri::command]
pub fn import_questions(db: State<DbState>, path: String) -> Result<QuestionsBank, String> {
    let content =
        std::fs::read_to_string(&path).map_err(|e| format!("No se pudo leer el archivo: {e}"))?;
    let root: Value = serde_json::from_str(content.trim_start_matches('\u{feff}'))
        .map_err(|e| format!("El archivo no es un JSON válido: {e}"))?;

    let certificacion = root
        .get("Certificacion")
        .and_then(Value::as_str)
        .ok_or("Falta el campo \"Certificacion\".")?
        .to_string();
    let items = root
        .get("Preguntas")
        .and_then(Value::as_array)
        .ok_or("Falta el arreglo \"Preguntas\".")?;
    if items.is_empty() {
        return Err("El archivo no contiene preguntas.".into());
    }
    let preguntas = parse_all(items)?;

    let mut conn = db.conn()?;
    let tx = conn.transaction().map_err(err)?;
    tx.execute("DELETE FROM preguntas", []).map_err(err)?;
    tx.execute("DELETE FROM certification", []).map_err(err)?;
    // Reinicia los ids para que vuelvan a empezar en 1 en el orden del archivo:
    // las imágenes (001p1.png, 001r.png…) se nombran según ese id.
    tx.execute(
        "DELETE FROM sqlite_sequence WHERE name IN ('preguntas', 'respuestas')",
        [],
    )
    .map_err(err)?;
    tx.execute("INSERT INTO certification (id, nombre) VALUES (1, ?1)", params![certificacion])
        .map_err(err)?;
    for (orden, p) in preguntas.iter().enumerate() {
        insert_pregunta(&tx, p, orden as i64)?;
    }
    tx.commit().map_err(err)?;
    load_bank(&conn)
}

/// Exporta el banco en el mismo formato que se importa. "Oculta" no se
/// exporta: es un ajuste local de esta instalación.
#[tauri::command]
pub fn export_questions(db: State<DbState>, path: String) -> Result<(), String> {
    let bank = {
        let conn = db.conn()?;
        load_bank(&conn)?
    };
    if bank.preguntas.is_empty() {
        return Err("No hay preguntas para exportar.".into());
    }
    let preguntas: Vec<Value> = bank
        .preguntas
        .iter()
        .map(|p| {
            json!({
                "Id": p.id,
                "TipoPregunta": p.tipo_pregunta,
                "Pregunta": p.pregunta,
                "PreguntaEsp": p.pregunta_esp,
                "UrlOrigen": p.url_origen,
                "DragAndDrop": p.drag_and_drop,
                "DropDown": p.drop_down,
                "Respuestas": p.respuestas.iter().map(|r| json!({
                    "Id": r.id,
                    "Respuesta": r.respuesta,
                    "RespuestaEsp": r.respuesta_esp,
                    "DropDown": r.drop_down,
                    "Drag": r.drag,
                    "Correcto": r.correcto,
                })).collect::<Vec<_>>(),
            })
        })
        .collect();
    let out = json!({
        "Certificacion": bank.certification.unwrap_or_default(),
        "Preguntas": preguntas,
    });
    let text = serde_json::to_string_pretty(&out).map_err(err)?;
    std::fs::write(&path, text).map_err(|e| format!("No se pudo escribir el archivo: {e}"))
}

/// Agrega una pregunta (objeto) o varias (arreglo) al final del banco.
#[tauri::command]
pub fn add_questions_json(db: State<DbState>, content: String) -> Result<QuestionsBank, String> {
    let root: Value = serde_json::from_str(&content).map_err(|e| format!("JSON inválido: {e}"))?;
    let preguntas = match &root {
        Value::Array(items) => parse_all(items)?,
        Value::Object(_) => vec![parse_pregunta(&root, 1)?],
        _ => return Err("El JSON debe ser un objeto de pregunta o un arreglo de preguntas.".into()),
    };
    if preguntas.is_empty() {
        return Err("El JSON no contiene preguntas.".into());
    }

    let mut conn = db.conn()?;
    let tx = conn.transaction().map_err(err)?;
    let mut orden = next_orden(&tx)?;
    for p in &preguntas {
        insert_pregunta(&tx, p, orden)?;
        orden += 1;
    }
    tx.commit().map_err(err)?;
    load_bank(&conn)
}
