import type { SQLiteDatabase } from "expo-sqlite"
import { readValue,writeValue } from "../local"
import { chatAccountKey } from "./history-model"
import {decodeAiMemory,type AiMemory} from "./memory-model"

export function aiMemoryKey(email:string){return "tobixai:memory:v1:"+chatAccountKey(email)}
export async function readAiMemory(db:SQLiteDatabase,email:string) {
  return decodeAiMemory(await readValue(db,aiMemoryKey(email)))
}
export async function writeAiMemory(db:SQLiteDatabase,email:string,state:AiMemory) {
  const canonical=decodeAiMemory(JSON.stringify(state))
  await writeValue(db,aiMemoryKey(email),JSON.stringify(canonical))
  return canonical
}
