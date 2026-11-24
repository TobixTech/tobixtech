import "server-only"
import {createHash,randomBytes,scryptSync,timingSafeEqual} from "node:crypto"
const PREFIX="scrypt:v1"
const KEYLEN=64

export function hashSecret(value:string){
 const salt=randomBytes(16).toString("hex")
 const derived=scryptSync(value,salt,KEYLEN).toString("hex")
 return `${PREFIX}:${salt}:${derived}`
}

export function verifySecret(value:string,stored:string){
 if(!stored)return false
 if(stored.startsWith(PREFIX+":")){
  const parts=stored.split(":")
  if(parts.length!==4||! /^[0-9a-f]{32}$/i.test(parts[2])||! /^[0-9a-f]{128}$/i.test(parts[3]))return false
  const expected=Buffer.from(parts[3],"hex")
  const provided=scryptSync(value,parts[2],KEYLEN)
  return timingSafeEqual(provided,expected)
 }
 // Legacy codes must be migrated to scrypt on successful verification.
 const a=createHash("sha256").update(value).digest()
 const b=createHash("sha256").update(stored).digest()
 return timingSafeEqual(a,b)
}

export function needsMigration(value:string){
 return Boolean(value&&!value.startsWith(PREFIX+":"))
}
