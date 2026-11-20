import { Router } from 'express';
import verificationController from './verification.controller.js';
import authenticate from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import { validateBody } from '../../middleware/validate.js';
import { submitVerificationSchema, adminDecisionSchema } from './verification.schema.js';

const router = Router();

// Submit verification documents (Donor or Recipient)
router.post(
  '/',
  authenticate,
  requireRole('DONOR', 'RECIPIENT'),
  validateBody(submitVerificationSchema),
  (req, res, next) => verificationController.submitVerification(req, res, next)
);

// Admin view verification queue
router.get(
  '/admin/queue',
  authenticate,
  requireRole('ADMIN'),
  (req, res, next) => verificationController.getVerificationQueue(req, res, next)
);

// Admin process decision on a submission
router.post(
  '/admin/:id/decision',
  authenticate,
  requireRole('ADMIN'),
  validateBody(adminDecisionSchema),
  (req, res, next) => verificationController.processDecision(req, res, next)
);

export default router;
