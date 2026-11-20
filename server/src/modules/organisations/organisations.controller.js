import organisationsService from './organisations.service.js';

export class OrganisationsController {
  async getMe(req, res, next) {
    try {
      const organisation = await organisationsService.getMe(req.org?.id);
      res.status(200).json({
        data: { organisation },
      });
    } catch (err) {
      next(err);
    }
  }

  async updateMe(req, res, next) {
    try {
      const organisation = await organisationsService.updateMe(req.org?.id, req.body);
      res.status(200).json({
        data: { organisation },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const organisationsController = new OrganisationsController();
export default organisationsController;
