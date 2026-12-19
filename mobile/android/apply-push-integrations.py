from pathlib import Path
p=Path('src/push-runtime.tsx')
s=p.read_text()
if 'export function useCampusPush()' not in s:
 s=s.replace('export function PushPanel()', 'export function useCampusPush(){const x=useContext(PushContext);return {attach:x?.attach,disable:x?.disable}}\nexport function PushPanel()')
p.write_text(s)
p=Path('src/official/hub.tsx')
s=p.read_text()
if 'import { useCampusPush }' not in s:
 s=s.replace('import type { TalkRequest }','import { useCampusPush } from "../push-runtime"\nimport type { TalkRequest }')
 s=s.replace('  const [email,setEmail]', '''  const {attach:attachPush,disable:disablePush}=useCampusPush()
  const pushEmail=profile?.email
  useEffect(()=>{
    if(!client||!pushEmail||!attachPush)return
    attachPush({email:pushEmail,request:(action,args,signal)=>client.request(action,args,signal)})
    return()=>attachPush(null)
  },[client,pushEmail,attachPush])
  const [email,setEmail]''')
 s=s.replace('    try{await client.signOut()}','    try{await disablePush?.(true).catch(()=>{});await client.signOut()}').replace('[client,db,onReset])','[client,db,onReset,disablePush])')
p.write_text(s)
p=Path('website/app/api/unibix/v1/route.ts')
s=p.read_text()
if 'import { isPushAction,pushApi }' not in s:
 s='import { isPushAction,pushApi } from "@/lib/unibix/push-api"\n'+s
 needle='    if(isTalkAction(action))'
 if needle not in s: raise ValueError('Check gateway dispatch manually')
 s=s.replace(needle,'    if(isPushAction(action))return await pushApi(db,id.userId,action,v)\n'+needle)
p.write_text(s)
