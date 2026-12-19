/** Only clear the exact choice confirmed by the server. */
export function withoutPending(pending: Readonly<Record<string,string>>, question: string, verifiedOption: string): Readonly<Record<string,string>> {
  if (!Object.hasOwn(pending,question) || pending[question] !== verifiedOption) return pending
  const next = {...pending}
  delete next[question]
  return next
}
