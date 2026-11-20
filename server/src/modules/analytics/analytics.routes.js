import { Router } from 'express';
import authenticate from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import * as analyticsController from './analytics.controller.js';

const router = Router();

// Public / open platform transparency metrics
router.get('/platform', analyticsController.getPlatformSummary);

// Authenticated organisation impact summary
router.get('/summary', authenticate, analyticsController.getOrganisationSummary);

// Admin-specific platform summary route
router.get(
  '/admin/summary',
  authenticate,
  requireRole('ADMIN'),
  analyticsController.getPlatformSummary
);

// Admin-specific timeseries route
router.get(
  '/admin/timeseries',
  authenticate,
  requireRole('ADMIN'),
  analyticsController.getTimeseries
);

export default router;
