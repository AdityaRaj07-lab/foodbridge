import * as adminService from './admin.service.js';
import * as reportsService from '../reports/reports.service.js';

export const getStats = async (req, res, next) => {
  try {
    const stats = await adminService.getAdminStats();
    res.status(200).json({ data: { stats } });
  } catch (error) {
    next(error);
  }
};

export const listUsers = async (req, res, next) => {
  try {
    const result = await adminService.listUsers(req.query);
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

export const listOrganisations = async (req, res, next) => {
  try {
    const result = await adminService.listOrganisations(req.query);
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

export const listListings = async (req, res, next) => {
  try {
    const result = await adminService.listListings(req.query);
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

export const suspendOrganisation = async (req, res, next) => {
  try {
    const org = await adminService.suspendOrganisation(req.params.id, req.user, req.body);
    res.status(200).json({
      message: 'Organisation suspended successfully',
      data: { organisation: org },
    });
  } catch (error) {
    next(error);
  }
};

export const suspendListing = async (req, res, next) => {
  try {
    const listing = await adminService.suspendListing(req.params.id, req.user, req.body);
    res.status(200).json({
      message: 'Listing suspended successfully',
      data: { listing },
    });
  } catch (error) {
    next(error);
  }
};

export const listReports = async (req, res, next) => {
  try {
    const result = await reportsService.listReports(req.query);
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

export const resolveReport = async (req, res, next) => {
  try {
    const report = await reportsService.resolveReport(req.params.id, req.user, req.body);
    res.status(200).json({
      message: 'Report resolved',
      data: { report },
    });
  } catch (error) {
    next(error);
  }
};

export const listAdminActions = async (req, res, next) => {
  try {
    const result = await adminService.listAdminActions(req.query);
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};
