import recipientsService from './recipients.service.js';

export class RecipientsController {
  async updateCapacities(req, res, next) {
    try {
      const capacities = await recipientsService.updateCapacities(req.org.id, req.body.capacities);
      res.status(200).json({
        data: { capacities },
      });
    } catch (err) {
      next(err);
    }
  }

  async updateCategories(req, res, next) {
    try {
      const categories = await recipientsService.updateCategories(req.org.id, req.body.categories);
      res.status(200).json({
        data: { categories },
      });
    } catch (err) {
      next(err);
    }
  }

  async updateSettings(req, res, next) {
    try {
      const recipientProfile = await recipientsService.updateSettings(req.org.id, req.body);
      res.status(200).json({
        data: { recipientProfile },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const recipientsController = new RecipientsController();
export default recipientsController;
