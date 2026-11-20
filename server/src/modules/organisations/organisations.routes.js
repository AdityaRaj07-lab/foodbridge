import { Router } from 'express';
import organisationsController from './organisations.controller.js';
import authenticate from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import { validateBody } from '../../middleware/validate.js';
import { updateOrgSchema } from './organisations.schema.js';

const router = Router();

router.get('/me', authenticate, requireRole('DONOR', 'RECIPIENT'), (req, res, next) => organisationsController.getMe(req, res, next));
router.patch('/me', authenticate, requireRole('DONOR', 'RECIPIENT'), validateBody(updateOrgSchema), (req, res, next) => organisationsController.updateMe(req, res, next));

export default router;
