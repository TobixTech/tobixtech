import type {SQLiteDatabase} from "expo-sqlite"
import type {SchoolGateway} from "../official/gateway"
import {readValue,writeValue} from "../local"
import {studyDay} from "./model"
type Marker={event:string;day:string}
const eventPattern=/^(chapter:[a-zA-Z0-9-]{1,90}:[0-9]{1,2}|offline:[a-z0-9-]{1,80}:[1-9][0-9]{0,6})$/

export async function transfer(db:SQLiteDatabase,client:SchoolGateway,account:string,signal:AbortSignal){
 const key="sync-marker:"+account
 let added=0
       const today=studyDay(),oldest=studyDay(new Date(Date.now()-365*86400000))
       await db.execAsync("CREATE TABLE IF NOT EXISTS synced_activity(account TEXT,day TEXT,event TEXT,PRIMARY KEY(account,day,event));")
       let cursor=Number(await readValue(db,key))||0
       for(let page=0;page<12&&!signal.aborted;page++){
         const rows=await db.getAllAsync<Marker>(`SELECT day,event FROM study_activity a WHERE account=? AND day BETWEEN ? AND ?
           AND (event LIKE 'chapter:%' OR event LIKE 'offline:%')
           AND NOT EXISTS (SELECT 1 FROM synced_activity b WHERE b.account=a.account AND b.day=a.day AND b.event=a.event)
           ORDER BY day,event LIMIT 100`,account,oldest,today)
         const data=await client.request("study-sync",{rows,cursor},signal) as {rows:(Marker&{seq:number})[]}
         if(signal.aborted)throw Error("Cancelled")
         if(!Array.isArray(data?.rows)||data.rows.length>100)throw Error()
         for(const row of data.rows){
           if(!Number.isSafeInteger(row.seq)||row.seq<=cursor||!eventPattern.test(row.event)||!/^\d{4}-\d\d-\d\d$/.test(row.day))throw Error()
           cursor=row.seq
           const r=await db.runAsync("INSERT OR IGNORE INTO study_activity(account,day,event) VALUES (?,?,?)",account,row.day,row.event)
           added+=r.changes
         }
         const all=[...rows,...data.rows]
         if(all.length)await db.runAsync("INSERT OR IGNORE INTO synced_activity(account,day,event) VALUES "+all.map(()=>"(?,?,?)").join(","),...all.flatMap(x=>[account,x.day,x.event]))
         if(data.rows.length)await writeValue(db,key,String(cursor))
         if(rows.length<100&&data.rows.length<100)return {added,more:false}
       }
       return {added,more:true}
}
