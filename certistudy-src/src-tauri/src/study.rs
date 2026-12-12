use std::collections::HashMap;

use chrono::{Duration, Local};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use tauri::State;

use crate::db::{err, DbState};

#[derive(Serialize)]
pub struct QuestionStat {
    pub right: i64,
    pub wrong: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Streak {
    pub count: i64,
    pub last_date: Option<String>,
}

#[derive(Serialize)]
pub struct Goal {
    pub date: Option<String>,
    pub answered: i64,
    pub target: i64,
}

#[derive(Serialize)]
pub struct SessionDay {
    pub date: String,
    pub correct: i64,
    pub total: i64,
}

#[derive(Serialize)]
pub struct StudyState {
    pub history: HashMap<String, QuestionStat>,
    pub streak: Streak,
    pub goal: Goal,
    pub sessions: Vec<SessionDay>,
}

fn today() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

fn yesterday() -> String {
    (Local::now() - Duration::days(1)).format("%Y-%m-%d").to_string()
}

/// El objetivo diario se reinicia cuando cambia el día.
fn roll_goal(conn: &Connection, today: &str) -> Result<(), String> {
    let goal_date: Option<String> = conn
        .query_row("SELECT goal_date FROM study_progress WHERE id = 1", [], |r| r.get(0))
        .optional()
        .map_err(err)?
        .flatten();
    if goal_date.as_deref() != Some(today) {
        conn.execute(
            "UPDATE study_progress SET goal_date = ?1, goal_answered = 0 WHERE id = 1",
            params![today],
        )
        .map_err(err)?;
    }
    Ok(())
}

fn load_state(conn: &Connection) -> Result<StudyState, String> {
    roll_goal(conn, &today())?;

    let mut history = HashMap::new();
    let mut stmt = conn
        .prepare("SELECT question_id, right, wrong FROM question_stats")
        .map_err(err)?;
    let rows = stmt
        .query_map([], |r| {
            Ok((r.get::<_, i64>(0)?, QuestionStat { right: r.get(1)?, wrong: r.get(2)? }))
        })
        .map_err(err)?;
    for row in rows {
        let (id, stat) = row.map_err(err)?;
        history.insert(id.to_string(), stat);
    }

    let (streak, goal) = conn
        .query_row(
            "SELECT streak_count, streak_last_date, goal_date, goal_answered, goal_target
             FROM study_progress WHERE id = 1",
            [],
            |r| {
                Ok((
                    Streak { count: r.get(0)?, last_date: r.get(1)? },
                    Goal { date: r.get(2)?, answered: r.get(3)?, target: r.get(4)? },
                ))
            },
        )
        .map_err(err)?;

    let mut stmt = conn
        .prepare("SELECT date, correct, total FROM study_sessions ORDER BY date ASC")
        .map_err(err)?;
    let sessions = stmt
        .query_map([], |r| Ok(SessionDay { date: r.get(0)?, correct: r.get(1)?, total: r.get(2)? }))
        .map_err(err)?
        .collect::<Result<Vec<_>, _>>()
        .map_err(err)?;

    Ok(StudyState { history, streak, goal, sessions })
}

#[tauri::command]
pub fn get_study_state(db: State<DbState>) -> Result<StudyState, String> {
    let conn = db.conn()?;
    load_state(&conn)
}

/// Registra una respuesta: estadística de la pregunta, racha, objetivo
/// diario y sesión del día (se conservan los últimos 30 días).
#[tauri::command]
pub fn record_answer(
    db: State<DbState>,
    question_id: i64,
    correct: bool,
) -> Result<StudyState, String> {
    let mut conn = db.conn()?;
    let today = today();
    let tx = conn.transaction().map_err(err)?;

    roll_goal(&tx, &today)?;

    let stat_sql = if correct {
        "INSERT INTO question_stats (question_id, right, wrong) VALUES (?1, 1, 0)
             ON CONFLICT(question_id) DO UPDATE SET right = right + 1"
    } else {
        "INSERT INTO question_stats (question_id, right, wrong) VALUES (?1, 0, 1)
             ON CONFLICT(question_id) DO UPDATE SET wrong = wrong + 1"
    };
    tx.execute(stat_sql, params![question_id]).map_err(err)?;

    let last_date: Option<String> = tx
        .query_row("SELECT streak_last_date FROM study_progress WHERE id = 1", [], |r| r.get(0))
        .map_err(err)?;
    if last_date.as_deref() != Some(today.as_str()) {
        let count: i64 = tx
            .query_row("SELECT streak_count FROM study_progress WHERE id = 1", [], |r| r.get(0))
            .map_err(err)?;
        let new_count = if last_date.as_deref() == Some(yesterday().as_str()) { count + 1 } else { 1 };
        tx.execute(
            "UPDATE study_progress SET streak_count = ?1, streak_last_date = ?2 WHERE id = 1",
            params![new_count, today],
        )
        .map_err(err)?;
    }

    tx.execute("UPDATE study_progress SET goal_answered = goal_answered + 1 WHERE id = 1", [])
        .map_err(err)?;

    tx.execute(
        "INSERT INTO study_sessions (date, correct, total) VALUES (?1, ?2, 1)
         ON CONFLICT(date) DO UPDATE SET correct = correct + ?2, total = total + 1",
        params![today, correct as i64],
    )
    .map_err(err)?;
    tx.execute(
        "DELETE FROM study_sessions WHERE date NOT IN
         (SELECT date FROM study_sessions ORDER BY date DESC LIMIT 30)",
        [],
    )
    .map_err(err)?;

    tx.commit().map_err(err)?;
    load_state(&conn)
}

#[tauri::command]
pub fn reset_study_progress(db: State<DbState>) -> Result<StudyState, String> {
    let conn = db.conn()?;
    conn.execute_batch(
        "DELETE FROM question_stats;
         DELETE FROM study_sessions;
         UPDATE study_progress SET streak_count = 0, streak_last_date = NULL,
                goal_date = NULL, goal_answered = 0, goal_target = 20 WHERE id = 1;",
    )
    .map_err(err)?;
    load_state(&conn)
}
