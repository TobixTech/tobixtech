import {createHash} from "node:crypto"

// Hash only public question text, option IDs and order, never the answer key.
export function paperRevision(questions: readonly unknown[]){
  return createHash("sha256").update(JSON.stringify(questions)).digest("hex")
}

export function compactSave<T extends {questions: readonly unknown[]}>(active:T,revision:unknown){
  if(typeof revision!=="string")return active
  const {questions,...state}=active
  if(paperRevision(questions)!==revision)throw new Error("Paper changed")
  return {...state,compact:true,revision}
}
