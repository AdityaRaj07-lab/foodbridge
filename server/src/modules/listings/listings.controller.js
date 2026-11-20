import listingsService from './listings.service.js';

export class ListingsController {
  async createListing(req, res, next) {
    try {
      const listing = await listingsService.createListing(req.user, req.body);
      res.status(201).json({
        data: { listing },
      });
    } catch (err) {
      next(err);
    }
  }

  async getListings(req, res, next) {
    try {
      const result = await listingsService.getListings(req.user || null, req.query);
      res.status(200).json({
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async getListingById(req, res, next) {
    try {
      const listing = await listingsService.getListingById(req.params.id, req.user || null);
      res.status(200).json({
        data: { listing },
      });
    } catch (err) {
      next(err);
    }
  }

  async updateListing(req, res, next) {
    try {
      const listing = await listingsService.updateListing(req.params.id, req.user, req.body);
      res.status(200).json({
        data: { listing },
      });
    } catch (err) {
      next(err);
    }
  }

  async publishListing(req, res, next) {
    try {
      const listing = await listingsService.publishListing(req.params.id, req.user);
      res.status(200).json({
        data: { listing },
      });
    } catch (err) {
      next(err);
    }
  }

  async cancelListing(req, res, next) {
    try {
      const listing = await listingsService.cancelListing(req.params.id, req.user, req.body.reason);
      res.status(200).json({
        data: { listing },
      });
    } catch (err) {
      next(err);
    }
  }

  async uploadPhoto(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'No photo file provided',
          },
        });
      }
      const photoUrl = `/uploads/${req.file.filename}`;
      const listing = await listingsService.addPhoto(req.params.id, req.user, photoUrl);
      res.status(200).json({
        data: {
          photoUrl,
          listing,
        },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const listingsController = new ListingsController();
export default listingsController;
