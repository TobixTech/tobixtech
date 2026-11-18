/** Trusted administrator authorization only.
 * Supabase user_metadata can be modified by the user and must never grant admin access.
 * app_metadata is set exclusively by trusted server-side Supabase Auth operations.
 */
export function hasTrustedAdminRole(
  user: { app_metadata?: { role?: unknown; is_admin?: unknown } } | null | undefined,
): boolean {
  return user?.app_metadata?.role === "admin" || user?.app_metadata?.is_admin === true
}
