import { describe, it, expect } from 'vitest';
import { findInviteTo, inviteExpiryFrom, isInviteExpired, normaliseEmail } from './invites';

const now = new Date('2026-12-29T12:00:00Z');

describe('normaliseEmail', () => {
  it('trims and lowercases', () => {
    expect(normaliseEmail('  Friend@Example.COM ')).toBe('friend@example.com');
  });
});

describe('isInviteExpired', () => {
  it('compares the expiry with now, treating the exact moment as expired', () => {
    expect(isInviteExpired('2026-12-29T12:00:01Z', now)).toBe(false);
    expect(isInviteExpired('2026-12-29T12:00:00Z', now)).toBe(true);
    expect(isInviteExpired('2026-12-20T12:00:00Z', now)).toBe(true);
  });
});

describe('inviteExpiryFrom', () => {
  it('gives a fresh 7 days', () => {
    expect(inviteExpiryFrom(now)).toBe('2027-01-05T12:00:00.000Z');
  });
});

describe('findInviteTo', () => {
  const invites = [
    { token: 'new', toEmail: 'Friend@Example.com' },
    { token: 'old', toEmail: 'friend@example.com' },
  ];

  it('matches whatever the letter case, taking the first', () => {
    expect(findInviteTo(invites, ' friend@example.COM')?.token).toBe('new');
  });

  it('returns undefined when there is no invite to that address', () => {
    expect(findInviteTo(invites, 'someone@example.com')).toBeUndefined();
  });
});
