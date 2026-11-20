import { Router } from 'express';
import recipientsController from './recipients.controller.js';
import authenticate from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import { validateBody } from '../../middleware/validate.js';
import {
  updateCapacitiesSchema,
  updateCategoriesSchema,
  updateSettingsSchema,
} from './recipients.schema.js';

const router = Router();

router.put(
  '/me/capacities',
  authenticate,
  requireRole('RECIPIENT'),
  validateBody(updateCapacitiesSchema),
  (req, res, next) => recipientsController.updateCapacities(req, res, next)
);

router.put(
  '/me/categories',
  authenticate,
  requireRole('RECIPIENT'),
  validateBody(updateCategoriesSchema),
  (req, res, next) => recipientsController.updateCategories(req, res, next)
);

router.patch(
  '/me/settings',
  authenticate,
  requireRole('RECIPIENT'),
  validateBody(updateSettingsSchema),
  (req, res, next) => recipientsController.updateSettings(req, res, next)
);

export default router;
