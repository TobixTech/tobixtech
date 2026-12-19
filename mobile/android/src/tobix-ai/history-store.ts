import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite"
import { chatAccountKey, historyThreadLimit, restoreChat, serializeChat, type ChatThread } from "./history-model"

let dbTask:Promise<SQLiteDatabase>|null=null
let queue:Promise<unknown>=Promise.resolve()
function chatDatabase(){
  if(dbTask) return dbTask
  const opening=(async()=>{
    const db=await openDatabaseAsync("unibix-ai-history.db")
    await db.execAsync(`
      PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS ai_conversations (
        account TEXT NOT NULL, id TEXT NOT NULL,
        title TEXT NOT NULL, updated_at INTEGER NOT NULL, transcript TEXT NOT NULL,
        PRIMARY KEY (account,id)
      );
      CREATE INDEX IF NOT EXISTS ai_conversations_recent ON ai_conversations(account,updated_at DESC,id DESC);
    `)
    return db
  })()
  dbTask=opening
  void opening.catch(()=>{if(dbTask===opening)dbTask=null})
  return opening
}
function run<T>(job:(db:SQLiteDatabase)=>Promise<T>):Promise<T>{
  const result=queue.then(async()=>job(await chatDatabase()))
  queue=result.catch(()=>undefined)
  return result
}
export function loadChats(email:string) {
  const account=chatAccountKey(email)
  return run(async db=>{
    const rows=await db.getAllAsync<Parameters<typeof restoreChat>[0]>(
      "SELECT id,title,updated_at,transcript FROM ai_conversations WHERE account=? ORDER BY updated_at DESC,id DESC LIMIT ?",account,historyThreadLimit)
    return rows.flatMap(row=>{const thread=restoreChat(row);return thread?[thread]:[]})
  })
}
export function saveChat(email:string,thread:ChatThread) {
  const account=chatAccountKey(email)
  const transcript=serializeChat(thread)
  if(!restoreChat({id:thread.id,title:thread.title,updated_at:thread.updatedAt,transcript})) throw new Error("Invalid saved conversation")
  return run(async db=>{
    await db.withTransactionAsync(async()=>{
      await db.runAsync(`INSERT INTO ai_conversations (account,id,title,updated_at,transcript) VALUES (?,?,?,?,?)
        ON CONFLICT(account,id) DO UPDATE SET title=excluded.title, updated_at=excluded.updated_at, transcript=excluded.transcript`,account,thread.id,thread.title,thread.updatedAt,transcript)
      await db.runAsync(`DELETE FROM ai_conversations WHERE account=? AND id NOT IN
        (SELECT id FROM ai_conversations WHERE account=? ORDER BY updated_at DESC,id DESC LIMIT ?)`,account,account,historyThreadLimit)
    })
  })
}
export function deleteChat(email:string,id:string) {
  const account=chatAccountKey(email)
  return run(async db=>{await db.runAsync("DELETE FROM ai_conversations WHERE account=? AND id=?",account,id)})
}
