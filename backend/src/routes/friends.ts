import { Router } from 'express';
import type { Response } from 'express';
import { Resend } from 'resend';
import { authenticate, authenticateToken } from '../lib/authenticate';
import type { AdminClient } from '../lib/authenticate';
import { validateFriendNotification, canEmailInvite, buildInviteEmail } from '../lib/friends';
import type { InviteRow } from '../lib/friends';
import { createRateLimiter } from '../lib/idTip';

const router = Router();

const allowInvite = createRateLimiter(10, 60 * 60 * 1000); // per user per hour
const allowNotify = createRateLimiter(30, 10 * 60 * 1000); // per user per 10 minutes

async function displayNameOf(admin: AdminClient, userId: string): Promise<string> {
  const { data } = await admin.from('profiles').select('display_name').eq('id', userId).maybeSingle();
  return (data as { display_name: string | null } | null)?.display_name ?? 'A friend';
}

// POST /api/friends/send-invite-email   { token }
// Emails an invite the signed-in caller has already written to Supabase. The recipient, sender name
// and link all come from our side, so this can't be used to send arbitrary mail.
router.post('/send-invite-email', async (req, res) => {
  const auth = await authenticate(req, res, false, 'friend-invite');
  if (!auth) return;
  const { admin, caller } = auth;

  const token = req.body?.token;
  if (typeof token !== 'string' || !token) return res.status(400).json({ error: 'Missing required fields' });

  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev';
  if (!apiKey) {
    console.error('RESEND_API_KEY not set');
    return res.status(500).json({ error: 'Email service not configured' });
  }

  const { data, error: inviteErr } = await admin.from('friend_invites')
    .select('token, from_user_id, to_email, status, expires_at').eq('token', token).maybeSingle();
  if (inviteErr) console.error('[friend-invite] lookup:', inviteErr.message);
  const invite = data as InviteRow | null;
  if (!canEmailInvite(invite, caller.id, new Date())) return res.status(404).json({ error: 'Invite not found' });
  if (!allowInvite(caller.id)) return res.status(429).json({ error: 'Too many invites - try again later' });

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from: `BurdyGurdy <${fromEmail}>`,
      to: invite.to_email,
      ...buildInviteEmail({
        fromDisplayName: await displayNameOf(admin, caller.id),
        token: invite.token,
        baseUrl: process.env.PUBLIC_APP_URL ?? 'https://burdygurdy.com',
      }),
    });
    if (error) throw new Error(error.message);
    res.json({ ok: true });
  } catch (err) {
    console.error('Resend error:', err instanceof Error ? err.message : String(err));
    res.status(500).json({ error: 'Failed to send email' });
  }
});

/** Inserts one notification row per friend of the (verified) sender. */
async function notifyFriendsOf(admin: AdminClient, userId: string, body: unknown, res: Response) {
  const parsed = validateFriendNotification(body);
  if (!parsed.ok) return res.status(400).json({ error: parsed.error });
  if (!allowNotify(userId)) return res.status(429).json({ error: 'Too many notifications - try again later' });

  const { data: friendships } = await admin
    .from('friendships')
    .select('user_id_a, user_id_b')
    .or(`user_id_a.eq.${userId},user_id_b.eq.${userId}`);
  if (!friendships?.length) return res.json({ ok: true, notified: 0 });

  const displayName = await displayNameOf(admin, userId);
  const rows = (friendships as Array<{ user_id_a: string; user_id_b: string }>).map(f => ({
    recipient_user_id:   f.user_id_a === userId ? f.user_id_b : f.user_id_a,
    sender_user_id:      userId,
    sender_display_name: displayName,
    type:                parsed.value.type,
    data:                parsed.value.data,
  }));

  const { error } = await admin.from('notifications').insert(rows);
  if (error) return res.status(500).json({ error: error.message });
  return res.json({ ok: true, notified: rows.length });
}

// POST /api/friends/notify
// Fan-out: inserts one notification row per friend of the authenticated caller.
router.post('/notify', async (req, res) => {
  const auth = await authenticate(req, res, false, 'friend-notify');
  if (auth) await notifyFriendsOf(auth.admin, auth.caller.id, req.body, res);
});

// POST /api/friends/notify-beacon
// Beacon variant of /notify - accepts the auth token in the request body so it
// can be called from navigator.sendBeacon() (which cannot set custom headers).
router.post('/notify-beacon', async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : null;
  const auth = await authenticateToken(token, req, res, false, 'friend-notify');
  if (auth) await notifyFriendsOf(auth.admin, auth.caller.id, req.body, res);
});

export default router;
