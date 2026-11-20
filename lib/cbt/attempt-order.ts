/**
 * Deterministic, per-attempt question order.
 *
 * We intentionally start from a canonical id order rather than the order
 * returned by PostgREST, which can change between requests. The attempt ID
 * provides the seed, so refreshing the same attempt never reshuffles its map.
 * Question and option IDs remain untouched: scoring and autosave stay valid.
 */
export function shuffleQuestionsForAttempt<T extends { id: string }>(
  questions: readonly T[],
  attemptId: string,
): T[] {
  const ordered = [...questions].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  if (!attemptId || ordered.length < 2) return ordered
  let state = 2166136261
  for (let i = 0; i < attemptId.length; i++) {
    state ^= attemptId.charCodeAt(i)
    state = Math.imul(state, 16777619)
  }
  state >>>= 0
  if (state === 0) state = 0x9e3779b9
  const nextRandom = () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return state >>> 0
  }
  for (let i = ordered.length - 1; i > 0; i--) {
    const j = nextRandom() % (i + 1)
    ;[ordered[i], ordered[j]] = [ordered[j], ordered[i]]
  }
  return ordered
}
