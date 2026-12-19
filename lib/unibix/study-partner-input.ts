const uuid=(x:unknown)=>typeof x==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x)
const code=(x:string)=>x.replace(/\s+/g,"").toUpperCase()
const field=(x:unknown)=>typeof x==="string"?x.trim().replace(/\s+/g," "):""
export function partnerInput(value:unknown){
  if(!value||typeof value!=="object"||Array.isArray(value))return null
  const x=value as Record<string,unknown>,action=x.action
  if(typeof action!=="string")return null
  if(action==="inbox"||action==="status"||action==="leave")return {action,input:{}}
  if(action==="save"){
    const alias=field(x.alias),department=field(x.department),level=Number(x.level)
    const strength=field(x.strength),focus=field(x.focus),period=field(x.period),goal=field(x.goal),style=field(x.style)
    const courses=[...new Set(field(x.courses).split(",").map(code).filter(Boolean))]
    if(x.consent!==true||!/^\p{L}[\p{L} .'-]{1,22}$/u.test(alias)||!/^\p{L}[\p{L} &.'-]{1,70}$/u.test(department)||
      ![100,200,300,400,500,600].includes(level)||!courses.length||courses.length>6||
      courses.some(c=>!/^([A-Z]{2,8})[0-9]{2,4}$/.test(c))||!["Morning","Afternoon","Evening"].includes(period)||
      !["CBT practice","Read together","Revision"].includes(goal)||!["Online","On campus","Either"].includes(style)||
      [strength,focus].some(t=>!/^[\p{L}\p{N} .'-]{0,45}$/u.test(t)))return null
    return {action,input:{alias,department,level,courses,period,goal,style,strength,focus}}
  }
  const {person,pair,slot}=x
  if(action==="circle"&&typeof x.course==="string"&&/^[A-Z]{2,8}[0-9]{2,4}$/.test(x.course)&&[1,3,5,7,10].includes(Number(x.target)))return {action,input:{course:x.course,target:Number(x.target)}}
  if(uuid(x.group)&&(action==="join"||action==="exit"||action==="step"&&Number.isInteger(x.previous)))return {action,input:{group:x.group,previous:x.previous}}
  if(!uuid(person))return null
  if(action==="block"||action==="unblock")return {action,input:{person}}
  if(action==="report"){
    const reason=field(x.reason)
    return reason.length>=5&&reason.length<=350?{action,input:{person,reason}}:null
  }
  if(action==="invite"){
    const course=code(field(x.course))
    return /^[A-Z]{2,8}[0-9]{2,4}$/.test(course)?{action,input:{person,course}}:null
  }
  if(!uuid(pair))return null
  if(action==="close"||action==="accept")return {action,input:{person,pair}}
  if(action==="add"&&uuid(x.group))return {action,input:{person,pair,group:x.group}}
  if(action==="message"){
    const text=field(x.text)
    return text&&text.length<=400&&!/(https?:|www\.|@|(?:\d[ .-]*){8})/i.test(text)?{action,input:{person,pair,text}}:null
  }
  if(action==="battle")return {action,input:{person,pair}}
  if(action==="submit"&&uuid(x.battle)&&Array.isArray(x.answers)&&x.answers.length===5&&x.answers.every(n=>Number.isInteger(n)&&n>=0&&n<=3))
    return {action,input:{person,pair,battle:x.battle,answers:x.answers}}
  if(action==="plan"){
    const date=field(x.starts)
    if(!/^\d{4}-\d{2}-\d{2} [012]\d:[0-5]\d$/.test(date))return null
    const local=date.replace(" ","T")
    const parsed=new Date(local+":00Z")
    if(!Number.isFinite(+parsed)||parsed.toISOString().slice(0,16)!==local)return null
    return {action,input:{person,pair,starts:local+":00+01:00"}}
  }
  if(uuid(slot)&&["confirm","cancel","done"].includes(action))return {action,input:{person,pair,slot}}
  return null
}
