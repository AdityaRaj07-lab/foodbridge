import { Router } from 'express';
import authenticate from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import { validateBody } from '../../middleware/validate.js';
import * as adminController from './admin.controller.js';
import * as analyticsController from '../analytics/analytics.controller.js';
import { suspendSchema } from './admin.schema.js';
import { resolveReportSchema } from '../reports/reports.schema.js';

const router = Router();

// All admin routes strictly require authentication and ADMIN role
router.use(authenticate, requireRole('ADMIN'));

// Platform-level overview statistics
router.get('/stats', adminController.getStats);

// User & Organisation oversight
router.get('/users', adminController.listUsers);
router.get('/organisations', adminController.listOrganisations);
router.post(
  '/organisations/:id/suspend',
  validateBody(suspendSchema),
  adminController.suspendOrganisation
);

// Listing oversight
router.get('/listings', adminController.listListings);
router.post(
  '/listings/:id/suspend',
  validateBody(suspendSchema),
  adminController.suspendListing
);

// Report triage & resolution
router.get('/reports', adminController.listReports);
router.post(
  '/reports/:id/resolve',
  validateBody(resolveReportSchema),
  adminController.resolveReport
);

// Audit logs
router.get('/actions', adminController.listAdminActions);

// Administrative Analytics
router.get('/analytics/summary', analyticsController.getPlatformSummary);
router.get('/analytics/timeseries', analyticsController.getTimeseries);

export default router;
