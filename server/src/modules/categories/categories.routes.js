import { Router } from 'express';
import categoriesController from './categories.controller.js';
import authenticate from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import { validateBody } from '../../middleware/validate.js';
import { updateCategorySchema } from './categories.schema.js';

const router = Router();

// Public listing
router.get('/', (req, res, next) => categoriesController.listCategories(req, res, next));

// Admin update maxHoldingHours / cold chain
router.patch(
  '/admin/:id',
  authenticate,
  requireRole('ADMIN'),
  validateBody(updateCategorySchema),
  (req, res, next) => categoriesController.updateCategory(req, res, next)
);

export default router;
