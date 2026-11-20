import { Router } from 'express';
import authenticate from '../../middleware/auth.js';
import { requireRole, requireVerifiedOrg } from '../../middleware/rbac.js';
import { validateBody } from '../../middleware/validate.js';
import * as requestsController from './requests.controller.js';
import {
  acceptRequestSchema,
  declineRequestSchema,
  cancelRequestSchema,
  schedulePickupSchema,
  confirmCollectedSchema,
  confirmDeliveredSchema,
  reportFailedSchema,
  createFeedbackSchema,
} from './requests.schema.js';

const router = Router();

// List own organisation's requests (or all for admin)
router.get('/', authenticate, requestsController.listRequests);

// Get single request detail with timeline
router.get('/:id', authenticate, requestsController.getRequest);

// Accept request / offer
router.post(
  '/:id/accept',
  authenticate,
  validateBody(acceptRequestSchema),
  requestsController.acceptRequest
);

// Decline request / offer
router.post(
  '/:id/decline',
  authenticate,
  validateBody(declineRequestSchema),
  requestsController.declineRequest
);

// Cancel request
router.post(
  '/:id/cancel',
  authenticate,
  validateBody(cancelRequestSchema),
  requestsController.cancelRequest
);

// Schedule pickup window & collector
router.put(
  '/:id/pickup',
  authenticate,
  validateBody(schedulePickupSchema),
  requestsController.schedulePickup
);

// Confirm collected (Donor)
router.post(
  '/:id/collected',
  authenticate,
  requireRole('DONOR', 'ADMIN'),
  validateBody(confirmCollectedSchema),
  requestsController.confirmCollected
);

// Confirm delivered (Recipient)
router.post(
  '/:id/delivered',
  authenticate,
  requireRole('RECIPIENT', 'ADMIN'),
  validateBody(confirmDeliveredSchema),
  requestsController.confirmDelivered
);

// Report failed
router.post(
  '/:id/failed',
  authenticate,
  validateBody(reportFailedSchema),
  requestsController.reportFailed
);

// Submit feedback
router.post(
  '/:id/feedback',
  authenticate,
  validateBody(createFeedbackSchema),
  requestsController.submitFeedback
);

export default router;
