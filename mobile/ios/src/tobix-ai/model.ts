export type AiTurn = { role: "user" | "assistant"; content: string }
export const aiMessageLimit = 900
const replyLimit = 3000
const ctxLimit = 8000
const control = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u

export function aiMessage(raw: string) {
  const value = raw.trim()
  return value && value.length <= aiMessageLimit && !control.test(value) ? value : null
}

// Trim only complete older pairs, preserving a user-first alternating dialogue.
// The server independently checks the same limits.
export function aiContext(history: readonly AiTurn[], prompt: string): AiTurn[] {
  const user = aiMessage(prompt)
  if (!user) throw new Error("Invalid message")
  const pairs: AiTurn[] = []
  let budget = ctxLimit - user.length
  for (let i = history.length - 2; i >= 0 && pairs.length < 8; i -= 2) {
    const a = history[i], b = history[i + 1]
    if (a.role !== "user" || b.role !== "assistant"
      || !aiMessage(a.content) || !b.content || b.content.length > replyLimit || control.test(b.content)) break
    const width = a.content.length + b.content.length
    if (width > budget) break
    budget -= width
    pairs.unshift({ role: "user", content: a.content }, { role: "assistant", content: b.content })
  }
  return [...pairs, { role: "user", content: user }]
}

export function aiReply(result: unknown): string | null {
  if (typeof result !== "object" || result === null || Array.isArray(result) || !("reply" in result)
    || typeof result.reply !== "string" || result.reply.length > replyLimit
    || control.test(result.reply)) return null
  return result.reply.trim() || null
}

export function aiError(error: unknown) {
  const status = typeof error === "object" && error !== null && "status" in error ? error.status : null
  if (status === 429) return "You’ve reached the TobixAI message limit. Try again later."
  if (status === 401 || status === 403) return "Sign in to UniBix again, then retry your message."
  return "TobixAI couldn’t respond. Your message is still here. Try again."
}
