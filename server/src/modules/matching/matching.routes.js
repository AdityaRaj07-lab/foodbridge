import { Router } from 'express';
import authenticate from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import * as matchingController from './matching.controller.js';

const router = Router();

// POST /api/v1/listings/:id/matches - compute and store suggestions
router.post(
  '/:id/matches',
  authenticate,
  requireRole('DONOR', 'ADMIN'),
  matchingController.computeMatches
);

// GET /api/v1/listings/:id/matches - get latest suggestions
router.get(
  '/:id/matches',
  authenticate,
  requireRole('DONOR', 'ADMIN'),
  matchingController.getMatches
);

// POST /api/v1/listings/:id/offers - donor offers allocations to recipients
router.post(
  '/:id/offers',
  authenticate,
  requireRole('DONOR'),
  matchingController.createOffers
);

export default router;
