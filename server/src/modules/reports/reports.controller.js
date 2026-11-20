import * as reportsService from './reports.service.js';

export const submitReport = async (req, res, next) => {
  try {
    const report = await reportsService.createReport(req.user, req.body);
    res.status(201).json({
      message: 'Issue report submitted successfully',
      data: { report },
    });
  } catch (error) {
    next(error);
  }
};

export const listReports = async (req, res, next) => {
  try {
    const result = await reportsService.listReports(req.query);
    res.status(200).json({
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const resolveReport = async (req, res, next) => {
  try {
    const report = await reportsService.resolveReport(req.params.id, req.user, req.body);
    res.status(200).json({
      message: 'Report status updated',
      data: { report },
    });
  } catch (error) {
    next(error);
  }
};
