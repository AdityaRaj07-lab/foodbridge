import { Router } from 'express';
import usersController from './users.controller.js';
import authenticate from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { updateUserSchema } from './users.schema.js';

const router = Router();

router.patch('/me', authenticate, validateBody(updateUserSchema), (req, res, next) => usersController.updateMe(req, res, next));

export default router;
