import { z } from "zod"
import { uidPattern } from "@/lib/unibix/identity"

const id = z.string().regex(uidPattern)
export const difficulties = ["easy","medium","hard","unknown"] as const
const quota = z.number().int().min(0).max(30)
const quotas = z.object({easy:quota,medium:quota,hard:quota,unknown:quota}).strict()
const group = z.object({
  subject:z.string().trim().min(1).max(80),
  bankIds:z.array(id).min(1).max(20).refine(ids=>new Set(ids).size===ids.length),
  quotas,
}).strict().refine(g=>Object.values(g.quotas).some(n=>n>0), "Choose questions for each subject.")
const track = z.object({
  title:z.string().trim().min(2).max(80),
  kind:z.enum(["mixed","subject"]),
  prizeEligible:z.boolean(),
  durationSeconds:z.number().int().min(60).max(3600).multipleOf(60),
  groups:z.array(group).min(1).max(10),
}).strict().superRefine((t,ctx)=>{
  const total=t.groups.reduce((n,g)=>n+Object.values(g.quotas).reduce((a,b)=>a+b,0),0)
  if(total<15||total>30) ctx.addIssue({code:z.ZodIssueCode.custom,message:"Each track must contain 15–30 questions."})
  if(t.kind==="mixed"&&t.groups.length<2||t.kind==="subject"&&t.groups.length!==1||t.kind==="subject"&&t.prizeEligible)
    ctx.addIssue({code:z.ZodIssueCode.custom,message:"Mixed tracks need multiple subjects; subject tracks have one subject and no prize."})
  const subjects=t.groups.map(g=>g.subject.trim().normalize("NFKC").toLowerCase())
  if(new Set(subjects).size!==subjects.length) ctx.addIssue({code:z.ZodIssueCode.custom,message:"Use unique subjects in a track."})
  const banks=t.groups.flatMap(g=>g.bankIds)
  if(new Set(banks).size!==banks.length) ctx.addIssue({code:z.ZodIssueCode.custom,message:"Assign a bank to only one subject within each track."})
})
const draft = z.object({
  title:z.string().trim().min(3).max(120),
  opensAt:z.string().datetime(),
  closesAt:z.string().datetime(),
  tracks:z.array(track).min(1).max(10),
}).strict()
export const builderPayload=z.discriminatedUnion("action",[
  z.object({action:z.literal("banks"),search:z.string().trim().max(120),offset:z.number().int().min(0).max(10000)}).strict(),
  z.object({action:z.literal("read"),id}).strict(),
  draft.extend({action:z.literal("create")}),
  draft.extend({action:z.literal("edit"),id,revision:z.number().int().min(1).max(1_000_000)}),
])
export type BuilderTrack=z.infer<typeof track>
export type BuilderGroup=z.infer<typeof group>
export type BuilderDraft={id:string;title:string;opens_at:string;closes_at:string;draft_revision:number;tracks:BuilderTrack[]}
export type EligibleBank={id:string;title:string;course_code:string|null;department:string|null;level:string|number|null;counts:Record<typeof difficulties[number],number>}
export function builderWindowError(input:z.infer<typeof draft>, now=Date.now()):string|null {
  const opens=Date.parse(input.opensAt),closes=Date.parse(input.closesAt)
  if(!Number.isFinite(opens)||!Number.isFinite(closes)||opens<=now||closes<opens+Math.max(...input.tracks.map(t=>t.durationSeconds))*1000)
    return "Choose a future opening time and enough time for every track."
  const mixed=input.tracks.filter(t=>t.kind==="mixed")
  if(mixed.length!==1||!mixed[0].prizeEligible) return "Create exactly one official mixed track; only that track is prize-eligible."
  const names=input.tracks.map(t=>t.title.trim().normalize("NFKC").toLowerCase())
  if(new Set(names).size!==names.length) return "Track names must be unique."
  return null
}
