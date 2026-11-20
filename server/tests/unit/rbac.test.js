import { describe, it, expect, vi } from 'vitest';
import { requireRole, requireVerifiedOrg } from '../../src/middleware/rbac.js';
import { ForbiddenError } from '../../src/utils/errors.js';

describe('RBAC Middleware Unit Tests', () => {
  it('requireRole allows request with matching role', () => {
    const req = { user: { role: 'DONOR' } };
    const res = {};
    const next = vi.fn();

    requireRole('DONOR', 'ADMIN')(req, res, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('requireRole rejects request with wrong role with ForbiddenError (403)', () => {
    const req = { user: { role: 'RECIPIENT' } };
    const res = {};
    const next = vi.fn();

    requireRole('DONOR', 'ADMIN')(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('FORBIDDEN');
  });

  it('requireVerifiedOrg blocks PENDING organisation with 403', () => {
    const req = {
      user: { role: 'DONOR' },
      org: { verificationStatus: 'PENDING' },
    };
    const res = {};
    const next = vi.fn();

    requireVerifiedOrg(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(403);
    expect(err.message).toContain('Only verified organisations can perform this action');
  });

  it('requireVerifiedOrg allows VERIFIED organisation', () => {
    const req = {
      user: { role: 'DONOR' },
      org: { verificationStatus: 'VERIFIED' },
    };
    const res = {};
    const next = vi.fn();

    requireVerifiedOrg(req, res, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('requireVerifiedOrg allows ADMIN regardless of org status', () => {
    const req = {
      user: { role: 'ADMIN' },
      org: null,
    };
    const res = {};
    const next = vi.fn();

    requireVerifiedOrg(req, res, next);
    expect(next).toHaveBeenCalledWith();
  });
});
