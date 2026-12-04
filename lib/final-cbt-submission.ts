// The classic scorer stores a finalized low-score CBT as "failed".
export const FINAL_CBT_STATUSES = ["submitted","failed"] as const
export function isFinalCbtSubmission(status: string, submittedAt: string | null): submittedAt is string {
  return (status === "submitted" || status === "failed") && !!submittedAt && Number.isFinite(Date.parse(submittedAt))
}
