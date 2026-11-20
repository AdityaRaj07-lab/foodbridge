import { Router } from 'express';
import authenticate from '../../middleware/auth.js';
import * as notificationsController from './notifications.controller.js';

const router = Router();

// GET /api/v1/notifications - list notifications with unread count
router.get('/', authenticate, notificationsController.listNotifications);

// POST /api/v1/notifications/read-all - mark all as read
router.post('/read-all', authenticate, notificationsController.markAllAsRead);

// POST /api/v1/notifications/:id/read - mark single as read
router.post('/:id/read', authenticate, notificationsController.markAsRead);

export default router;
