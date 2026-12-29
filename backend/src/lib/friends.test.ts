import { describe, it, expect } from 'vitest';
import { validateFriendNotification, canEmailInvite, buildInviteEmail, FRIEND_NOTIFICATION_DATA_MAX } from './friends';

describe('validateFriendNotification', () => {
  it.each(['login', 'victory', 'logout', 'session'])('accepts %s', type => {
    expect(validateFriendNotification({ type, data: { a: 1 } })).toEqual({ ok: true, value: { type, data: { a: 1 } } });
  });
  it('defaults missing data to an empty object', () => {
    expect(validateFriendNotification({ type: 'login' })).toEqual({ ok: true, value: { type: 'login', data: {} } });
  });
  it('rejects admin message types, non-object data and oversized data', () => {
    expect(validateFriendNotification({ type: 'feedback_reply', data: {} }).ok).toBe(false);
    expect(validateFriendNotification({ type: 'login', data: 'x' }).ok).toBe(false);
    expect(validateFriendNotification({ type: 'login', data: [] }).ok).toBe(false);
    expect(validateFriendNotification({ type: 'login', data: { x: 'a'.repeat(FRIEND_NOTIFICATION_DATA_MAX) } }).ok).toBe(false);
    expect(validateFriendNotification(undefined).ok).toBe(false);
  });
});

describe('canEmailInvite', () => {
  const now = new Date('2026-12-23T12:00:00Z');
  const invite = { token: 't', from_user_id: 'me', to_email: 'a@b.c', status: 'pending', expires_at: '2026-12-30T00:00:00Z' };
  it('allows the sender to email a live invite', () => {
    expect(canEmailInvite(invite, 'me', now)).toBe(true);
  });
  it('rejects a missing, foreign, used or expired invite', () => {
    expect(canEmailInvite(null, 'me', now)).toBe(false);
    expect(canEmailInvite(invite, 'someone-else', now)).toBe(false);
    expect(canEmailInvite({ ...invite, status: 'accepted' }, 'me', now)).toBe(false);
    expect(canEmailInvite({ ...invite, expires_at: '2026-12-01T00:00:00Z' }, 'me', now)).toBe(false);
  });
});

describe('buildInviteEmail', () => {
  it('links to our site and escapes the sender name', () => {
    const e = buildInviteEmail({ fromDisplayName: '<a href="https://evil.example">Win</a>', token: 'abc', baseUrl: 'https://burdygurdy.com/' });
    expect(e.html).toContain('href="https://burdygurdy.com/?invite=abc"');
    expect(e.html).not.toContain('<a href="https://evil.example"');
    expect(e.html).toContain('&lt;a href=');
  });
  it('flattens and shortens the name used in the subject', () => {
    const e = buildInviteEmail({ fromDisplayName: `Bob\n${'x'.repeat(200)}`, token: 'abc', baseUrl: 'https://burdygurdy.com' });
    expect(e.subject).not.toContain('\n');
    expect(e.subject.length).toBeLessThan(110);
  });
});
