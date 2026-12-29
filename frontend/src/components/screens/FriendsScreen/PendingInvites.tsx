import { useState } from 'react';
import { cancelInvite, resendInvite } from '../../../lib/friends';
import type { SentInvite } from '../../../lib/friends';
import { isInviteExpired } from '../../../lib/invites';

interface Props {
  invites: SentInvite[];
  /** Called after an invite was resent, cancelled, or turned out to be gone. */
  onChanged: () => void;
}

function timeAgo(iso: string): string {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return 'just now';
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}

/** Invites the user has sent that haven't been accepted yet, with resend and cancel. */
export function PendingInvites({ invites, onChanged }: Props) {
  const [busy, setBusy]                       = useState<{ token: string; action: 'resend' | 'cancel' } | null>(null);
  const [confirmingToken, setConfirmingToken] = useState<string | null>(null);
  const [message, setMessage]                 = useState<{ ok: boolean; text: string } | null>(null);

  async function run(invite: SentInvite, action: 'resend' | 'cancel') {
    setBusy({ token: invite.token, action });
    setMessage(null);
    try {
      const result = action === 'resend' ? await resendInvite(invite) : await cancelInvite(invite.token);
      setMessage(result.ok
        ? { ok: true, text: action === 'resend' ? `Invite sent again to ${invite.toEmail}.` : `Invite to ${invite.toEmail} cancelled.` }
        : { ok: false, text: result.error ?? 'Something went wrong' });
    } catch {
      setMessage({ ok: false, text: 'Something went wrong. Check your connection and try again.' });
    } finally {
      setBusy(null);
      setConfirmingToken(null);
      onChanged();
    }
  }

  // Stay visible for the message after the last invite is cancelled.
  if (invites.length === 0 && !message) return null;

  const now = new Date();

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
        Pending Invites ({invites.length})
      </p>
      <ul className="space-y-3">
        {invites.map(inv => (
          <li key={inv.token} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
            <div className="min-w-0">
              <p className="text-slate-700 break-all">{inv.toEmail}</p>
              <p className="text-xs text-slate-400">
                {isInviteExpired(inv.expiresAt, now)
                  ? <span className="text-amber-700 font-medium">Expired</span>
                  : timeAgo(inv.createdAt)}
              </p>
            </div>
            {confirmingToken === inv.token ? (
              <div className="flex items-center gap-3 text-xs">
                <span className="text-slate-600">Cancel this invite?</span>
                <button
                  onClick={() => run(inv, 'cancel')}
                  disabled={busy !== null}
                  className="py-1 text-red-600 hover:text-red-800 font-medium underline disabled:opacity-50"
                >
                  {busy?.token === inv.token ? 'Cancelling…' : 'Yes, cancel'}
                </button>
                <button
                  onClick={() => setConfirmingToken(null)}
                  disabled={busy !== null}
                  className="py-1 text-slate-500 hover:text-slate-700 underline disabled:opacity-50"
                >
                  Keep
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-xs">
                <button
                  onClick={() => run(inv, 'resend')}
                  disabled={busy !== null}
                  aria-label={`Resend invite to ${inv.toEmail}`}
                  className="py-1 text-forest-600 hover:text-forest-800 underline disabled:opacity-50"
                >
                  {busy?.token === inv.token ? 'Sending…' : 'Resend'}
                </button>
                <button
                  onClick={() => { setMessage(null); setConfirmingToken(inv.token); }}
                  disabled={busy !== null}
                  aria-label={`Cancel invite to ${inv.toEmail}`}
                  className="py-1 text-slate-500 hover:text-slate-700 underline disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {message && (
        <p role="status" className={`text-xs mt-3 ${message.ok ? 'text-emerald-600' : 'text-red-600'}`}>{message.text}</p>
      )}
    </div>
  );
}
