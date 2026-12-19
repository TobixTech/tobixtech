import type { SQLiteDatabase } from "expo-sqlite"

export async function readNoticeIds(db: SQLiteDatabase, account: string) {
  await db.execAsync(`CREATE TABLE IF NOT EXISTS campus_notice_reads (
    account TEXT NOT NULL, notice TEXT NOT NULL, PRIMARY KEY (account, notice)
  );`)
  const rows = await db.getAllAsync<{ notice: string }>("SELECT notice FROM campus_notice_reads WHERE account = ?", account)
  return new Set(rows.map(row => row.notice))
}

export async function persistNoticeIds(db: SQLiteDatabase, account: string, ids: readonly string[]) {
  // Bound parameters, and batches comfortably below SQLite's parameter limit.
  const unique = [...new Set(ids)]
  for (let index = 0; index < unique.length; index += 200) {
    const batch = unique.slice(index, index + 200)
    await db.runAsync(
      "INSERT OR IGNORE INTO campus_notice_reads (account, notice) VALUES " + batch.map(() => "(?, ?)").join(", "),
      ...batch.flatMap(id => [account, id]),
    )
  }
}
