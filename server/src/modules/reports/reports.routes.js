import { Router } from 'express';
import authenticate from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import { validateBody } from '../../middleware/validate.js';
import * as reportsController from './reports.controller.js';
import { createReportSchema, resolveReportSchema } from './reports.schema.js';

const router = Router();

// POST /api/v1/reports - any authenticated user can file a report
router.post(
  '/',
  authenticate,
  validateBody(createReportSchema),
  reportsController.submitReport
);

export default router;
