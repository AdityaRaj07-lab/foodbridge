import prisma from '../../db/prisma.js';
import { NotFoundError } from '../../utils/errors.js';

export class CategoriesService {
  async listCategories() {
    return prisma.foodCategory.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async updateCategory(categoryId, data) {
    const existing = await prisma.foodCategory.findUnique({
      where: { id: categoryId },
    });

    if (!existing) {
      throw new NotFoundError('Food category not found');
    }

    return prisma.foodCategory.update({
      where: { id: categoryId },
      data,
    });
  }
}

export const categoriesService = new CategoriesService();
export default categoriesService;
