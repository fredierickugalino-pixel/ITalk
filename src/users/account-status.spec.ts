import { isActiveAccountStatus } from './account-status.js';

describe('isActiveAccountStatus', () => {
  it('accepts active status regardless of capitalization or surrounding spaces', () => {
    expect(isActiveAccountStatus('active')).toBe(true);
    expect(isActiveAccountStatus('Active')).toBe(true);
    expect(isActiveAccountStatus(' ACTIVE ')).toBe(true);
  });

  it('rejects blocked, inactive, and missing status values', () => {
    expect(isActiveAccountStatus('blocked')).toBe(false);
    expect(isActiveAccountStatus('Inactive')).toBe(false);
    expect(isActiveAccountStatus(undefined)).toBe(false);
  });
});
