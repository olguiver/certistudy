// Banco de preguntas. Formato JSON de importación/exportación:
//
// { "Certificacion": "DP-900",
//   "Preguntas": [ { "Id": 1, "TipoPregunta": "DropDown", "Pregunta": "...",
//                    "PreguntaEsp": "...", "UrlOrigen": "...", "DragAndDrop": "",
//                    "DropDown": "... {{drop1}}",
//                    "Respuestas": [ { "Id": 1, "Respuesta": "...", "RespuestaEsp": "...",
//                                      "DropDown": "1", "Drag": null, "Correcto": true } ] } ] }

import { AppError } from "./db.js";

// ── Lectura ──

function loadRespuestas(db, preguntaId) {
  return db
    .prepare(
      "SELECT id, respuesta, respuesta_esp, drop_down_grupo, drag, correcto FROM respuestas WHERE pregunta_id = ? ORDER BY orden ASC",
    )
    .all(preguntaId)
    .map((r) => ({
      Id: r.id,
      Respuesta: r.respuesta,
      RespuestaEsp: r.respuesta_esp,
      DropDown: r.drop_down_grupo,
      Drag: r.drag,
      Correcto: r.correcto !== 0,
    }));
}

function toPregunta(db, row) {
  return {
    id: row.id,
    TipoPregunta: row.tipo,
    Pregunta: row.pregunta,
    PreguntaEsp: row.pregunta_esp,
    UrlOrigen: row.url_origen,
    DragAndDrop: row.drag_and_drop,
    DropDown: row.drop_down,
    Respuestas: loadRespuestas(db, row.id),
    Oculta: row.oculta !== 0,
  };
}

const PREGUNTA_COLUMNS = "id, tipo, pregunta, pregunta_esp, url_origen, drag_and_drop, drop_down, oculta";

function loadPregunta(db, id) {
  const row = db.prepare(`SELECT ${PREGUNTA_COLUMNS} FROM preguntas WHERE id = ?`).get(id);
  if (!row) throw new AppError(`No existe la pregunta ${id}.`);
  return toPregunta(db, row);
}

function loadBank(db) {
  const certification =
    db.prepare("SELECT nombre FROM certification WHERE id = 1").pluck().get() ?? null;
  const preguntas = db
    .prepare(`SELECT ${PREGUNTA_COLUMNS} FROM preguntas ORDER BY orden ASC`)
    .all()
    .map((row) => toPregunta(db, row));
  return { certification, preguntas };
}

// ── Escritura ──

function validate(input) {
  if (!String(input.TipoPregunta ?? "").trim()) throw new AppError("Falta el tipo de pregunta.");
  if (!String(input.Pregunta ?? "").trim())
    throw new AppError("El texto de la pregunta no puede estar vacío.");
  if (!input.Respuestas?.length) throw new AppError("Agrega al menos una respuesta.");
}

function nextOrden(db) {
  return db.prepare("SELECT COALESCE(MAX(orden), -1) + 1 FROM preguntas").pluck().get();
}

function insertRespuestas(db, preguntaId, respuestas) {
  const stmt = db.prepare(
    `INSERT INTO respuestas (pregunta_id, orden, respuesta, respuesta_esp, drop_down_grupo, drag, correcto)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  respuestas.forEach((r, orden) => {
    const drag = r.Drag == null ? "" : String(r.Drag).trim();
    stmt.run(
      preguntaId,
      orden,
      r.Respuesta ?? "",
      r.RespuestaEsp ?? "",
      r.DropDown ?? "",
      drag === "" ? null : drag,
      r.Correcto ? 1 : 0,
    );
  });
}

function insertPregunta(db, input, orden) {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO preguntas (tipo, pregunta, pregunta_esp, url_origen, drag_and_drop, drop_down, orden)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.TipoPregunta,
      input.Pregunta,
      input.PreguntaEsp ?? "",
      input.UrlOrigen ?? "",
      input.DragAndDrop ?? "",
      input.DropDown ?? "",
      orden,
    );
  const id = Number(lastInsertRowid);
  insertRespuestas(db, id, input.Respuestas);
  return id;
}

// ── JSON (importar / exportar / agregar) ──

/** Lee un campo de texto tolerando números (ej. "DropDown": 1). */
function textField(obj, key) {
  const v = obj?.[key];
  return typeof v === "string" || typeof v === "number" ? String(v) : "";
}

function boolField(obj, key) {
  const v = obj?.[key];
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") return v.toLowerCase() === "true" || v === "1";
  return false;
}

/**
 * Convierte una pregunta en formato JSON de CertiStudy. `n` es su posición
 * (1-based) para los mensajes de error. Los campos Id se ignoran.
 */
function parsePregunta(obj, n) {
  const tipo = textField(obj, "TipoPregunta");
  if (!tipo.trim()) throw new AppError(`Pregunta #${n} sin "TipoPregunta".`);
  const respuestas = obj.Respuestas;
  if (!Array.isArray(respuestas) || respuestas.length === 0)
    throw new AppError(`Pregunta #${n} no tiene respuestas.`);

  return {
    TipoPregunta: tipo,
    Pregunta: textField(obj, "Pregunta"),
    PreguntaEsp: textField(obj, "PreguntaEsp"),
    UrlOrigen: textField(obj, "UrlOrigen"),
    DragAndDrop: textField(obj, "DragAndDrop"),
    DropDown: textField(obj, "DropDown"),
    Respuestas: respuestas.map((r) => ({
      Respuesta: textField(r, "Respuesta"),
      RespuestaEsp: textField(r, "RespuestaEsp"),
      DropDown: textField(r, "DropDown"),
      Drag: textField(r, "Drag") || null,
      Correcto: boolField(r, "Correcto"),
    })),
  };
}

function parseJson(content, prefix) {
  try {
    return JSON.parse(String(content).replace(/^﻿/, ""));
  } catch (e) {
    throw new AppError(`${prefix}: ${e.message}`);
  }
}

export const questionCommands = {
  get_questions_bank: (db) => loadBank(db),

  create_question: (db, { input }) => {
    validate(input);
    const id = db.transaction(() => insertPregunta(db, input, nextOrden(db)))();
    return loadPregunta(db, id);
  },

  /**
   * Reemplaza el contenido de la pregunta y sus respuestas. Conserva el id
   * (y por tanto su historial de aciertos/errores y sus imágenes).
   */
  update_question: (db, { id, input }) => {
    validate(input);
    db.transaction(() => {
      const { changes } = db
        .prepare(
          `UPDATE preguntas SET tipo = ?, pregunta = ?, pregunta_esp = ?, url_origen = ?, drag_and_drop = ?, drop_down = ?
           WHERE id = ?`,
        )
        .run(
          input.TipoPregunta,
          input.Pregunta,
          input.PreguntaEsp ?? "",
          input.UrlOrigen ?? "",
          input.DragAndDrop ?? "",
          input.DropDown ?? "",
          id,
        );
      if (changes === 0) throw new AppError(`No existe la pregunta ${id}.`);
      db.prepare("DELETE FROM respuestas WHERE pregunta_id = ?").run(id);
      insertRespuestas(db, id, input.Respuestas);
    })();
    return loadPregunta(db, id);
  },

  delete_question: (db, { id }) => {
    const { changes } = db.prepare("DELETE FROM preguntas WHERE id = ?").run(id);
    if (changes === 0) throw new AppError(`No existe la pregunta ${id}.`);
    return null;
  },

  set_question_oculta: (db, { id, oculta }) => {
    const { changes } = db.prepare("UPDATE preguntas SET oculta = ? WHERE id = ?").run(oculta ? 1 : 0, id);
    if (changes === 0) throw new AppError(`No existe la pregunta ${id}.`);
    return null;
  },

  /** Importar reemplaza el banco completo (y, en cascada, el historial). */
  import_questions: (db, { content }) => {
    const root = parseJson(content, "El archivo no es un JSON válido");
    if (typeof root?.Certificacion !== "string") throw new AppError('Falta el campo "Certificacion".');
    if (!Array.isArray(root.Preguntas)) throw new AppError('Falta el arreglo "Preguntas".');
    if (root.Preguntas.length === 0) throw new AppError("El archivo no contiene preguntas.");
    const preguntas = root.Preguntas.map((p, i) => parsePregunta(p, i + 1));

    db.transaction(() => {
      db.prepare("DELETE FROM preguntas").run();
      db.prepare("DELETE FROM certification").run();
      // Reinicia los ids para que vuelvan a empezar en 1 en el orden del archivo:
      // las imágenes (001p1.png, 001r.png…) se nombran según ese id.
      db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('preguntas', 'respuestas')").run();
      db.prepare("INSERT INTO certification (id, nombre) VALUES (1, ?)").run(root.Certificacion);
      preguntas.forEach((p, orden) => insertPregunta(db, p, orden));
    })();
    return loadBank(db);
  },

  /**
   * Devuelve el banco como texto JSON (el navegador lo descarga). "Oculta"
   * no se exporta: es un ajuste local de esta instalación.
   */
  export_questions: (db) => {
    const bank = loadBank(db);
    if (bank.preguntas.length === 0) throw new AppError("No hay preguntas para exportar.");
    const out = {
      Certificacion: bank.certification ?? "",
      Preguntas: bank.preguntas.map((p) => ({
        DragAndDrop: p.DragAndDrop,
        DropDown: p.DropDown,
        Id: p.id,
        Pregunta: p.Pregunta,
        PreguntaEsp: p.PreguntaEsp,
        Respuestas: p.Respuestas.map((r) => ({
          Correcto: r.Correcto,
          Drag: r.Drag,
          DropDown: r.DropDown,
          Id: r.Id,
          Respuesta: r.Respuesta,
          RespuestaEsp: r.RespuestaEsp,
        })),
        TipoPregunta: p.TipoPregunta,
        UrlOrigen: p.UrlOrigen,
      })),
    };
    return JSON.stringify(out, null, 2);
  },

  /** Agrega una pregunta (objeto) o varias (arreglo) al final del banco. */
  add_questions_json: (db, { content }) => {
    const root = parseJson(content, "JSON inválido");
    let preguntas;
    if (Array.isArray(root)) preguntas = root.map((p, i) => parsePregunta(p, i + 1));
    else if (root && typeof root === "object") preguntas = [parsePregunta(root, 1)];
    else throw new AppError("El JSON debe ser un objeto de pregunta o un arreglo de preguntas.");
    if (preguntas.length === 0) throw new AppError("El JSON no contiene preguntas.");

    db.transaction(() => {
      let orden = nextOrden(db);
      for (const p of preguntas) insertPregunta(db, p, orden++);
    })();
    return loadBank(db);
  },
};
