const actions = new Set(["ai-reply-start", "ai-reply-presence", "ai-reply-get", "ai-reply-ack"])
const requestPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const installationPattern = /^[a-f0-9]{16}$/
const control = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u
const object = v => v && typeof v === "object" && !Array.isArray(v)
const keysAre = (obj, keys) => Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj,k))
const valid = (s, max) => typeof s === "string" && s.length <= max && s.trim().length > 0 && !control.test(s)

export const isAiReplyAction = a => actions.has(a)

export function parseAiReply(input) {
  if (!object(input) || !isAiReplyAction(input.action)
      || typeof input.requestId !== "string" || !requestPattern.test(input.requestId)
      || typeof input.installationId !== "string" || !installationPattern.test(input.installationId)) return null
  const { action, requestId, installationId } = input
  const core = { action, requestId, installationId }
  const keys = Object.keys(core)
  if (action === "ai-reply-start") {
    if (!keysAre(input,[...keys,"message","history"]) || !valid(input.message,900)) return null
    const { history } = input
    if (!Array.isArray(history) || history.length > 8 || history.length % 2) return null
    const messages = []
    let total = input.message.trim().length
    for (let i=0;i<history.length;i++) {
      const turn = history[i], role = i%2 ? "assistant" : "user"
      if (!object(turn) || !keysAre(turn,["role","content"]) || turn.role !== role || !valid(turn.content,role === "user" ? 900 : 3000)) return null
      const content = turn.content.trim()
      total += content.length
      if (total > 8000) return null
      messages.push({role,content})
    }
    return {...core,messages:[...messages,{role:"user",content:input.message.trim()}]}
  }
  if (action === "ai-reply-presence") {
    if (!keysAre(input,[...keys,"state","revision"]) || !["foreground","background"].includes(input.state)
        || !Number.isInteger(input.revision) || input.revision < 1 || input.revision > 2147483647) return null
    return {...core,state:input.state,revision:input.revision}
  }
  return keysAre(input,keys) ? core : null
}
