import { describe, it, expect } from 'vitest';
import { isAdminUser } from './adminRole';

describe('isAdminUser', () => {
  it('accepts the flag in app_metadata', () => {
    expect(isAdminUser({ app_metadata: { is_admin: true } })).toBe(true);
  });
  it('ignores user_metadata, which users can edit themselves', () => {
    const user = { app_metadata: {}, user_metadata: { is_admin: true } };
    expect(isAdminUser(user)).toBe(false);
  });
  it('requires exactly true', () => {
    expect(isAdminUser({ app_metadata: { is_admin: 'true' } })).toBe(false);
    expect(isAdminUser({})).toBe(false);
    expect(isAdminUser(null)).toBe(false);
  });
});
