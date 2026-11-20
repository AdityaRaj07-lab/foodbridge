import usersService from './users.service.js';

export class UsersController {
  async updateMe(req, res, next) {
    try {
      const user = await usersService.updateMe(req.user.id, req.body);
      res.status(200).json({
        data: { user },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const usersController = new UsersController();
export default usersController;
