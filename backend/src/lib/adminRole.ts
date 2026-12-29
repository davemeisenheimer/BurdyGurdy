/**
 * Whether a Supabase user is an admin. Reads app_metadata, which only the service role can write.
 * Never use user_metadata for this: signed-in users can edit their own.
 */
export function isAdminUser(user: { app_metadata?: Record<string, unknown> | null } | null | undefined): boolean {
  return user?.app_metadata?.is_admin === true;
}
