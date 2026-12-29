/** Pure rules for friend invites. Database and email calls live in lib/friends.ts. */

/** How long an invite can be accepted for. Matches the wording in the invite email. */
export const INVITE_LIFETIME_DAYS = 7;

/** Account emails are stored in lowercase, and invites are matched to them exactly. */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isInviteExpired(expiresAt: string, now: Date): boolean {
  return new Date(expiresAt) <= now;
}

/** The expiry to give an invite that is sent, or sent again, now. */
export function inviteExpiryFrom(now: Date): string {
  return new Date(now.getTime() + INVITE_LIFETIME_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

/** The first invite already addressed to this email, ignoring letter case. */
export function findInviteTo<T extends { toEmail: string }>(invites: T[], email: string): T | undefined {
  const target = normaliseEmail(email);
  return invites.find(i => normaliseEmail(i.toEmail) === target);
}
