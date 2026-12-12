/** Fecha local en formato YYYY-MM-DD. */
function localDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** El objetivo diario se reinicia cuando cambia el día. */
function rollGoal(db, today) {
  const goalDate = db.prepare("SELECT goal_date FROM study_progress WHERE id = 1").pluck().get();
  if (goalDate !== today) {
    db.prepare("UPDATE study_progress SET goal_date = ?, goal_answered = 0 WHERE id = 1").run(today);
  }
}

function loadState(db) {
  rollGoal(db, localDate());

  const history = {};
  for (const row of db.prepare("SELECT question_id, right, wrong FROM question_stats").all()) {
    history[String(row.question_id)] = { right: row.right, wrong: row.wrong };
  }

  const p = db
    .prepare(
      `SELECT streak_count, streak_last_date, goal_date, goal_answered, goal_target
       FROM study_progress WHERE id = 1`,
    )
    .get();

  const sessions = db.prepare("SELECT date, correct, total FROM study_sessions ORDER BY date ASC").all();

  return {
    history,
    streak: { count: p.streak_count, lastDate: p.streak_last_date },
    goal: { date: p.goal_date, answered: p.goal_answered, target: p.goal_target },
    sessions,
  };
}

export const studyCommands = {
  get_study_state: (db) => loadState(db),

  /**
   * Registra una respuesta: estadística de la pregunta, racha, objetivo
   * diario y sesión del día (se conservan los últimos 30 días).
   */
  record_answer: (db, { questionId, correct }) => {
    const today = localDate();
    db.transaction(() => {
      rollGoal(db, today);

      db.prepare(
        correct
          ? `INSERT INTO question_stats (question_id, right, wrong) VALUES (?, 1, 0)
             ON CONFLICT(question_id) DO UPDATE SET right = right + 1`
          : `INSERT INTO question_stats (question_id, right, wrong) VALUES (?, 0, 1)
             ON CONFLICT(question_id) DO UPDATE SET wrong = wrong + 1`,
      ).run(Number(questionId));

      const lastDate = db.prepare("SELECT streak_last_date FROM study_progress WHERE id = 1").pluck().get();
      if (lastDate !== today) {
        const count = db.prepare("SELECT streak_count FROM study_progress WHERE id = 1").pluck().get();
        const next = lastDate === localDate(-1) ? count + 1 : 1;
        db.prepare("UPDATE study_progress SET streak_count = ?, streak_last_date = ? WHERE id = 1").run(
          next,
          today,
        );
      }

      db.prepare("UPDATE study_progress SET goal_answered = goal_answered + 1 WHERE id = 1").run();

      db.prepare(
        `INSERT INTO study_sessions (date, correct, total) VALUES (@date, @correct, 1)
         ON CONFLICT(date) DO UPDATE SET correct = correct + @correct, total = total + 1`,
      ).run({ date: today, correct: correct ? 1 : 0 });
      db.prepare(
        `DELETE FROM study_sessions WHERE date NOT IN
         (SELECT date FROM study_sessions ORDER BY date DESC LIMIT 30)`,
      ).run();
    })();
    return loadState(db);
  },

  reset_study_progress: (db) => {
    db.exec(`
      DELETE FROM question_stats;
      DELETE FROM study_sessions;
      UPDATE study_progress SET streak_count = 0, streak_last_date = NULL,
             goal_date = NULL, goal_answered = 0, goal_target = 20 WHERE id = 1;
    `);
    return loadState(db);
  },
};
