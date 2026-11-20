import * as analyticsService from './analytics.service.js';

export const getOrganisationSummary = async (req, res, next) => {
  try {
    const data = await analyticsService.getOrganisationAnalytics(req.user, req.query);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
};

export const getPlatformSummary = async (req, res, next) => {
  try {
    const data = await analyticsService.getPlatformAnalytics(req.query);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
};

export const getTimeseries = async (req, res, next) => {
  try {
    const data = await analyticsService.getAdminTimeseries(req.query);
    res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
};
