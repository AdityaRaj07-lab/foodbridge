import verificationService from './verification.service.js';

export class VerificationController {
  async submitVerification(req, res, next) {
    try {
      const record = await verificationService.submitVerification(req.org?.id, req.body);
      res.status(201).json({
        data: { record },
      });
    } catch (err) {
      next(err);
    }
  }

  async getVerificationQueue(req, res, next) {
    try {
      const queue = await verificationService.getVerificationQueue(req.query.status);
      res.status(200).json({
        data: { queue },
      });
    } catch (err) {
      next(err);
    }
  }

  async processDecision(req, res, next) {
    try {
      const result = await verificationService.processDecision(
        req.params.id,
        req.user.id,
        req.body
      );
      res.status(200).json({
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const verificationController = new VerificationController();
export default verificationController;
