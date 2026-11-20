import { z } from 'zod';
import * as matchingService from './matching.service.js';

export const createOffersSchema = z.object({
  offers: z
    .array(
      z.object({
        recipientOrgId: z.string().uuid('Invalid recipient organisation ID'),
        quantity: z.number().positive('Quantity must be greater than zero'),
      })
    )
    .min(1, 'At least one offer is required'),
});

export const computeMatches = async (req, res, next) => {
  try {
    const result = await matchingService.computeAndStoreMatches(req.params.id, req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getMatches = async (req, res, next) => {
  try {
    const result = await matchingService.getLatestMatches(req.params.id, req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const createOffers = async (req, res, next) => {
  try {
    const validated = createOffersSchema.parse(req.body);
    const result = await matchingService.createOffers(req.params.id, req.user, validated.offers);
    res.status(201).json({
      message: 'Donation offers sent successfully',
      offers: result,
    });
  } catch (error) {
    next(error);
  }
};
