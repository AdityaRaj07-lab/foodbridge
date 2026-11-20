import categoriesService from './categories.service.js';

export class CategoriesController {
  async listCategories(req, res, next) {
    try {
      const categories = await categoriesService.listCategories();
      res.status(200).json({
        data: { categories },
      });
    } catch (err) {
      next(err);
    }
  }

  async updateCategory(req, res, next) {
    try {
      const category = await categoriesService.updateCategory(req.params.id, req.body);
      res.status(200).json({
        data: { category },
      });
    } catch (err) {
      next(err);
    }
  }
}

export const categoriesController = new CategoriesController();
export default categoriesController;
