const origin="https://tobixfuoye.com.ng"
export type TalkInline = {kind:"text"|"bold"|"italic"|"code";label:string}|{kind:"link";label:string;url:string;talkSlug?:string}
export type TalkBlock = {kind:"text"|"heading"|"quote"|"item";value:TalkInline[];level?:number;marker?:string}|{kind:"rule"}
export function safeTalkLink(raw:string):{url:string;talkSlug?:string}|null{
 if(!raw||raw.length>2048||/[\\\s\u0000-\u001f\u007f]/.test(raw)||raw.startsWith("//"))return null
 if(!raw.startsWith("/")&&!raw.toLowerCase().startsWith("https://"))return null
 try{
  const u=new URL(raw,origin)
  if(u.protocol!=="https:"||u.username||u.password||u.port||!/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname)||/\.(?:local|internal|localhost|test|invalid|example)$/i.test(u.hostname))return null
  const slug=/^\/talk\/([a-z0-9][a-z0-9-]{0,119})\/?$/.exec(u.pathname)?.[1]
  return {url:u.href,...(slug&&u.origin===origin?{talkSlug:slug}:{})}
 }catch{return null}
}
export function talkInline(value:string):TalkInline[]{
 const out:TalkInline[]=[]
 const re=/\[([^\]\n]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|\$Cal(?::\s*([^$]+))?\$/g
 let i=0
 for(const m of value.matchAll(re)){
  const at=m.index??0
  if(at>i)out.push({kind:"text",label:value.slice(i,at)})
  if(m[1]&&m[2]){
   const safe=safeTalkLink(m[2])
   out.push(safe?{kind:"link",label:m[1],...safe}:{kind:"text",label:m[1]})
  }else if(m[3])out.push({kind:"code",label:m[3]})
  else if(m[4])out.push({kind:"bold",label:m[4]})
  else if(m[5])out.push({kind:"italic",label:m[5]})
  else out.push({kind:"text",label:m[6]?.trim()||"Screening calculator"})
  i=at+m[0].length
 }
 if(i<value.length)out.push({kind:"text",label:value.slice(i)})
 return out
}
export function talkBlocks(body:string):TalkBlock[]{
 const blocks:TalkBlock[]=[]
 let paragraph:string[]=[]
 const flush=()=>{if(paragraph.length)blocks.push({kind:"text",value:talkInline(paragraph.join(" "))});paragraph=[]}
 for(const raw of body.replace(/\r\n?/g,"\n").split("\n")){
  const line=raw.trim()
  if(!line||/^\/ADS\\?$/i.test(line)){flush();continue}
  if(/^---+$/.test(line)){flush();blocks.push({kind:"rule"});continue}
  const h=/^(#{1,3})\s+(.+)$/.exec(line)
  if(h){flush();blocks.push({kind:"heading",level:h[1].length,value:talkInline(h[2])});continue}
  const q=/^>\s?(.*)$/.exec(line)
  if(q){flush();blocks.push({kind:"quote",value:talkInline(q[1])});continue}
  const p=/^([-*]|\d+\.)\s+(.+)$/.exec(line)
  if(p){flush();blocks.push({kind:"item",marker:/^\d/.test(p[1])?p[1]:"•",value:talkInline(p[2])});continue}
  paragraph.push(line)
 }
 flush()
 return blocks
}
export function talkExcerpt(body:string):string{
 return talkBlocks(body).flatMap(b=>b.kind==="rule"?[]:b.value.map(x=>x.label).join("")).join(" ")
}
