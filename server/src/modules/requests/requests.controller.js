import * as requestsService from './requests.service.js';

export const createRequest = async (req, res, next) => {
  try {
    const result = await requestsService.createRecipientRequest(req.params.id, req.user, req.body);
    res.status(201).json({
      message: 'Surplus donation request submitted successfully',
      data: { request: result },
    });
  } catch (error) {
    next(error);
  }
};

export const listRequests = async (req, res, next) => {
  try {
    const requests = await requestsService.listRequests(req.user, req.query);
    res.status(200).json({
      data: { requests },
    });
  } catch (error) {
    next(error);
  }
};

export const getRequest = async (req, res, next) => {
  try {
    const request = await requestsService.getRequestById(req.params.id, req.user);
    res.status(200).json({
      data: { request },
    });
  } catch (error) {
    next(error);
  }
};

export const acceptRequest = async (req, res, next) => {
  try {
    const result = await requestsService.transitionRequestStatus({
      requestId: req.params.id,
      toStatus: 'ACCEPTED',
      actorUser: req.user,
      reason: req.body.note || 'Request accepted by counterpart',
      additionalData: {
        recipientAckInspection: req.body.recipientAckInspection,
      },
    });
    res.status(200).json({
      message: 'Donation request accepted',
      data: { request: result },
    });
  } catch (error) {
    next(error);
  }
};

export const declineRequest = async (req, res, next) => {
  try {
    const result = await requestsService.transitionRequestStatus({
      requestId: req.params.id,
      toStatus: 'DECLINED',
      actorUser: req.user,
      reason: req.body.reason || 'Declined by counterpart',
    });
    res.status(200).json({
      message: 'Donation request declined',
      data: { request: result },
    });
  } catch (error) {
    next(error);
  }
};

export const cancelRequest = async (req, res, next) => {
  try {
    const result = await requestsService.transitionRequestStatus({
      requestId: req.params.id,
      toStatus: 'CANCELLED',
      actorUser: req.user,
      reason: req.body.reason || 'Cancelled by party',
    });
    res.status(200).json({
      message: 'Donation request cancelled',
      data: { request: result },
    });
  } catch (error) {
    next(error);
  }
};

export const schedulePickup = async (req, res, next) => {
  try {
    const pickup = await requestsService.schedulePickup(req.params.id, req.user, req.body);
    res.status(200).json({
      message: 'Pickup scheduled successfully',
      data: { pickup },
    });
  } catch (error) {
    next(error);
  }
};

export const confirmCollected = async (req, res, next) => {
  try {
    const collection = await requestsService.confirmCollected(req.params.id, req.user, req.body);
    res.status(200).json({
      message: 'Handover collection confirmed',
      data: { collection },
    });
  } catch (error) {
    next(error);
  }
};

export const confirmDelivered = async (req, res, next) => {
  try {
    const collection = await requestsService.confirmDelivered(req.params.id, req.user, req.body);
    res.status(200).json({
      message: 'Safe delivery confirmed by recipient',
      data: { collection },
    });
  } catch (error) {
    next(error);
  }
};

export const reportFailed = async (req, res, next) => {
  try {
    const result = await requestsService.transitionRequestStatus({
      requestId: req.params.id,
      toStatus: 'FAILED',
      actorUser: req.user,
      reason: req.body.reason,
    });
    res.status(200).json({
      message: 'Donation marked as failed',
      data: { request: result },
    });
  } catch (error) {
    next(error);
  }
};

export const submitFeedback = async (req, res, next) => {
  try {
    const feedback = await requestsService.createFeedback(req.params.id, req.user, req.body);
    res.status(201).json({
      message: 'Feedback submitted successfully',
      data: { feedback },
    });
  } catch (error) {
    next(error);
  }
};
