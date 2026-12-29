// Pure helpers for friend invites and friend notifications: validation and the invite email.
import { escapeHtml } from './feedback';

export const FRIEND_NOTIFICATION_TYPES = ['login', 'victory', 'logout', 'session'] as const;
export type FriendNotificationType = typeof FRIEND_NOTIFICATION_TYPES[number];
export const FRIEND_NOTIFICATION_DATA_MAX = 2000;

export interface FriendNotification { type: FriendNotificationType; data: Record<string, unknown> }

/**
 * Validates a friend notification. Only the types a player's own app sends are allowed, so nobody can
 * fake an admin message such as 'feedback_reply'.
 */
export function validateFriendNotification(
  body: unknown,
): { ok: true; value: FriendNotification } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  if (!(FRIEND_NOTIFICATION_TYPES as readonly unknown[]).includes(b.type)) return { ok: false, error: 'Invalid type' };
  const data = b.data ?? {};
  if (typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'Invalid data' };
  if (JSON.stringify(data).length > FRIEND_NOTIFICATION_DATA_MAX) return { ok: false, error: 'data is too large' };
  return { ok: true, value: { type: b.type as FriendNotificationType, data: data as Record<string, unknown> } };
}

export interface InviteRow { token: string; from_user_id: string; to_email: string; status: string; expires_at: string }

/** Whether the caller may have this invite emailed: it must be their own, unused and unexpired. */
export function canEmailInvite(invite: InviteRow | null, callerId: string, now: Date): invite is InviteRow {
  return invite !== null && invite.from_user_id === callerId && invite.status === 'pending' && new Date(invite.expires_at) > now;
}

const NAME_MAX = 60;

export function buildInviteEmail(p: { fromDisplayName: string; token: string; baseUrl: string }): { subject: string; text: string; html: string } {
  const name = p.fromDisplayName.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) || 'A BurdyGurdy player';
  const inviteUrl = `${p.baseUrl.replace(/\/+$/, '')}/?invite=${encodeURIComponent(p.token)}`;
  return {
    subject: `${name} invited you to be friends on BurdyGurdy`,
    text: `${name} has invited you to be friends on BurdyGurdy - the bird identification quiz app.\n\nAccept the invite here:\n${inviteUrl}\n\nThis invite expires in 7 days. If you don't have a BurdyGurdy account yet, you'll be able to create one when you click the link above.\n\nIf you didn't expect this email, you can safely ignore it.`,
    html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #2d6a4f;">You've been invited to BurdyGurdy!</h2>
          <p><strong>${escapeHtml(name)}</strong> wants to be friends with you on BurdyGurdy - the bird identification quiz app.</p>
          <p style="margin: 24px 0;">
            <a href="${escapeHtml(inviteUrl)}"
               style="background: #2d6a4f; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              Accept Friend Request
            </a>
          </p>
          <p style="color: #666; font-size: 13px;">
            This invite expires in 7 days. If you don't have a BurdyGurdy account yet,
            you'll be able to create one when you click the link above.
          </p>
          <p style="color: #999; font-size: 12px;">
            If you didn't expect this email, you can safely ignore it.
          </p>
        </div>
      `,
  };
}
