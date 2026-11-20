import { ForbiddenError } from '../utils/errors.js';

export const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new ForbiddenError('Authentication required'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new ForbiddenError(`Forbidden: User role ${req.user.role} is not permitted for this resource`));
  }

  next();
};

export const requireVerifiedOrg = (req, res, next) => {
  if (req.user?.role === 'ADMIN') {
    return next();
  }

  if (!req.org) {
    return next(new ForbiddenError('User does not belong to an organisation'));
  }

  if (req.org.verificationStatus !== 'VERIFIED') {
    return next(new ForbiddenError(`Organisation verification status is ${req.org.verificationStatus}. Only verified organisations can perform this action.`));
  }

  next();
};
