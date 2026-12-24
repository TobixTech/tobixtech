export type PublicRound = {
  id?: string; title: string; state: string; opens_at: string; closes_at: string; ended_at?: string|null; paused_at?:string|null; scheduled_closes_at?:string; duration_seconds: number
  questionCount?: number
}
export type ChallengePhase = "unavailable" | "upcoming" | "open" | "entry-closed" | "ended" | "paused"
export const challengeUrl = "https://app.unibix.com.ng/weekly-cbt"
export function challengePhase(round: PublicRound | null | undefined, now: number): ChallengePhase {
  if (!round || !Number.isFinite(now)) return "unavailable"
  const opens = Date.parse(round.opens_at), closes = Date.parse(round.closes_at)
  if (!Number.isFinite(opens) || !Number.isFinite(closes) || opens >= closes ||
      !Number.isFinite(round.duration_seconds) || round.duration_seconds <= 0) return "unavailable"
  if (round.state === "paused") return "paused"
  if (round.state === "closed" || now >= closes) return "ended"
  if (round.state === "draft") return "unavailable"
  if (now < opens || round.state === "scheduled") return "upcoming"
  if (round.state !== "open") return "unavailable"
  return now > closes - round.duration_seconds * 1000 ? "entry-closed" : "open"
}
export const phaseLabel: Record<ChallengePhase, string> = {
  paused:"Paused · timers frozen", unavailable:"Next round coming soon", upcoming:"Upcoming round", open:"Entries open",
  "entry-closed":"Entries closed", ended:"Round ended"
}
export function wat(value: string) {
  if (!Number.isFinite(Date.parse(value))) return "To be announced"
  return new Intl.DateTimeFormat("en-NG", {dateStyle:"medium", timeStyle:"short", timeZone:"Africa/Lagos"}).format(new Date(value)) + " WAT"
}
export function challengeEntryWindow(round:PublicRound|null|undefined){
  if(!round)return null
  const closes=Date.parse(round.closes_at),opens=Date.parse(round.opens_at),latest=closes-round.duration_seconds*1000
  if(!Number.isFinite(latest)||!Number.isFinite(opens)||latest<opens)return null
  return {latestStart:wat(new Date(latest).toISOString()),closes:wat(round.closes_at)}
}
export function verifiedResult(value: unknown): value is {score:number;total:number} {
  if (!value || typeof value !== "object") return false
  const {score,total} = value as {score?:unknown;total?:unknown}
  return typeof score === "number" && typeof total === "number" && Number.isInteger(score) &&
    Number.isInteger(total) && total >= 1 && total <= 30 && score >= 0 && score <= total
}
export function shareCopy(title:string, result?:{score:number;total:number}) {
  const text = result && verifiedResult(result)
    ? "I scored " + result.score + "/" + result.total + " in " + title + " on UniBix × TobixFuoye! Can you beat my score?"
    : "Think you can beat your coursemates? Join the UniBix × TobixFuoye CBT Challenge. Free entry for eligible FUOYE students."
  return { title:"UniBix × TobixFuoye CBT Challenge", text, url:challengeUrl }
}
export function whatsAppUrl(text:string, url=challengeUrl) {
  return "https://wa.me/?text=" + encodeURIComponent(text + "\n" + url)
}
