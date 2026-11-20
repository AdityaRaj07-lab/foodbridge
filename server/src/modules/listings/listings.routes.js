import { Router } from 'express';
import listingsController from './listings.controller.js';
import authenticate, { optionalAuthenticate } from '../../middleware/auth.js';
import { requireRole, requireVerifiedOrg } from '../../middleware/rbac.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import upload from '../../middleware/upload.js';
import {
  createListingSchema,
  updateListingSchema,
  queryListingsSchema,
} from './listings.schema.js';
import * as requestsController from '../requests/requests.controller.js';
import { createRequestSchema } from '../requests/requests.schema.js';

const router = Router();

// Browse / list listings (Public or Authenticated)
router.get(
  '/',
  optionalAuthenticate,
  validateQuery(queryListingsSchema),
  (req, res, next) => listingsController.getListings(req, res, next)
);

// Get single listing detail (Public or Authenticated)
router.get(
  '/:id',
  optionalAuthenticate,
  (req, res, next) => listingsController.getListingById(req, res, next)
);

// Create new surplus listing (Verified Donor only)
router.post(
  '/',
  authenticate,
  requireRole('DONOR'),
  requireVerifiedOrg,
  validateBody(createListingSchema),
  (req, res, next) => listingsController.createListing(req, res, next)
);

// Update existing listing (Donor Owner only)
router.patch(
  '/:id',
  authenticate,
  requireRole('DONOR'),
  validateBody(updateListingSchema),
  (req, res, next) => listingsController.updateListing(req, res, next)
);

// Publish listing from DRAFT to AVAILABLE
router.post(
  '/:id/publish',
  authenticate,
  requireRole('DONOR'),
  (req, res, next) => listingsController.publishListing(req, res, next)
);

// Cancel listing
router.post(
  '/:id/cancel',
  authenticate,
  requireRole('DONOR', 'ADMIN'),
  (req, res, next) => listingsController.cancelListing(req, res, next)
);

// Upload photo for listing
router.post(
  '/:id/photos',
  authenticate,
  requireRole('DONOR'),
  upload.single('photo'),
  (req, res, next) => listingsController.uploadPhoto(req, res, next)
);

// Request surplus allocation (Verified Recipient only)
router.post(
  '/:id/requests',
  authenticate,
  requireRole('RECIPIENT'),
  requireVerifiedOrg,
  validateBody(createRequestSchema),
  (req, res, next) => requestsController.createRequest(req, res, next)
);

export default router;
