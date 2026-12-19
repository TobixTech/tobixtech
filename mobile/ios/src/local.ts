import type { SQLiteDatabase } from "expo-sqlite"

export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS pilot_state (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS study_activity (
      account TEXT NOT NULL,
      day TEXT NOT NULL,
      event TEXT NOT NULL,
      PRIMARY KEY (account, day, event)
    );
    CREATE TABLE IF NOT EXISTS learning_results (
      account TEXT NOT NULL, id TEXT NOT NULL, exam TEXT NOT NULL, title TEXT NOT NULL,
      answered INTEGER NOT NULL CHECK(answered BETWEEN 0 AND total),
      score INTEGER NOT NULL CHECK(score BETWEEN 0 AND answered),
      total INTEGER NOT NULL CHECK(total BETWEEN 1 AND 200),
      day TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(account,id)
    );
    CREATE INDEX IF NOT EXISTS learning_previous ON learning_results(account,exam,created DESC);
    CREATE TRIGGER IF NOT EXISTS count_completed AFTER INSERT ON learning_results WHEN NEW.answered>0
    BEGIN
      INSERT OR IGNORE INTO study_activity(account,day,event) VALUES(NEW.account,NEW.day,'cbt:'||NEW.id);
    END;
    CREATE TABLE IF NOT EXISTS learning_time(account TEXT PRIMARY KEY,seconds INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS learning_marks (
      account TEXT NOT NULL, id TEXT NOT NULL, label TEXT NOT NULL, body TEXT NOT NULL,
      created INTEGER NOT NULL, PRIMARY KEY(account,id)
    );
  `)
}
export async function readValue(db: SQLiteDatabase,key: string) {
  const r = await db.getFirstAsync<{value:string}>("SELECT value FROM pilot_state WHERE key = ?", key)
  return r?.value ?? null
}
export async function writeValue(db: SQLiteDatabase,key: string,value: string) {
  await db.runAsync("INSERT INTO pilot_state (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",key,value)
}
export async function removeValue(db: SQLiteDatabase,key: string) {
  await db.runAsync("DELETE FROM pilot_state WHERE key = ?",key)
}
