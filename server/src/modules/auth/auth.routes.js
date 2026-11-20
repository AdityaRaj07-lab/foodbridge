import { Router } from 'express';
import authController from './auth.controller.js';
import { validateBody } from '../../middleware/validate.js';
import { registerSchema, loginSchema } from './auth.schema.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import authenticate from '../../middleware/auth.js';

const router = Router();

router.post('/register', authLimiter, validateBody(registerSchema), (req, res, next) => authController.register(req, res, next));
router.post('/login', authLimiter, validateBody(loginSchema), (req, res, next) => authController.login(req, res, next));
router.post('/refresh', (req, res, next) => authController.refresh(req, res, next));
router.post('/logout', (req, res, next) => authController.logout(req, res, next));
router.get('/me', authenticate, (req, res, next) => authController.me(req, res, next));

export default router;
