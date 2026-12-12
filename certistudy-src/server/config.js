function readValue(db, key) {
  return db.prepare("SELECT value FROM app_config WHERE key = ?").pluck().get(key) ?? null;
}

function upsert(db, key, value) {
  db.prepare(
    `INSERT INTO app_config (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(key, value);
}

function loadConfig(db) {
  return {
    theme: readValue(db, "theme") ?? "dark",
    updatedAt: readValue(db, "theme_updated_at"),
  };
}

export const configCommands = {
  get_config: (db) => loadConfig(db),

  set_theme: (db, { theme }) => {
    upsert(db, "theme", theme === "light" ? "light" : "dark");
    upsert(db, "theme_updated_at", new Date().toISOString());
    return loadConfig(db);
  },
};
