export type AiCreditBalance={kind:"count";left:number}|{kind:"standard"}
export function creditBalance(raw:unknown):AiCreditBalance|undefined{
 if(!raw||typeof raw!=="object"||!("ai" in raw))return undefined
 const left=(raw as {ai:unknown}).ai
 if(left===null)return {kind:"standard"}
 if(typeof left==="number"&&Number.isSafeInteger(left)&&left>=0)return {kind:"count",left}
 return undefined
}
export function creditLabel(value:AiCreditBalance|undefined,loading=false){
 if(loading)return "Checking credits…"
 if(!value)return "Credits unavailable"
 if(value.kind==="standard")return "Standard AI limit"
 return value.left===1?"1 credit left":value.left+" credits left"
}
