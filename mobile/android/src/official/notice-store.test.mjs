import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { readNoticeIds, persistNoticeIds } from "./notice-store.ts"

function inMemory() {
  const db = new DatabaseSync(":memory:")
  return {
    execAsync: async sql => db.exec(sql),
    getAllAsync: async (sql, ...params) => db.prepare(sql).all(...params),
    runAsync: async (sql, ...params) => db.prepare(sql).run(...params),
  }
}

test("notice read marks persist, are idempotent, and are scoped to the profile", async () => {
  const db = inMemory()
  assert.deepEqual(await readNoticeIds(db, "fuoye/alice"), new Set())
  await persistNoticeIds(db, "fuoye/alice", ["a", "a", "b"])
  await persistNoticeIds(db, "fuoye/alice", ["a"])
  assert.deepEqual(await readNoticeIds(db, "fuoye/alice"), new Set(["a", "b"]))
  assert.deepEqual(await readNoticeIds(db, "fuoye/bob"), new Set())
})

test("empty marks and full batches are safe; ids and account keys are values, not SQL", async () => {
  const db = inMemory()
  const key = "fuoye/o'hare"
  await readNoticeIds(db, key)
  await persistNoticeIds(db, key, [])
  const ids = Array.from({ length: 411 }, (_, i) => "notice-'" + i)
  await persistNoticeIds(db, key, ids)
  assert.deepEqual(await readNoticeIds(db, key), new Set(ids))
})
