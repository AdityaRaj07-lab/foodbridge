import prisma from '../../db/prisma.js';
import { NotFoundError } from '../../utils/errors.js';

export class RecipientsService {
  async updateCapacities(recipientOrgId, capacities) {
    const profile = await prisma.recipientProfile.findUnique({
      where: { organisationId: recipientOrgId },
    });

    if (!profile) {
      throw new NotFoundError('Recipient profile not found');
    }

    return await prisma.$transaction(async (tx) => {
      // Upsert capacities per unit
      for (const cap of capacities) {
        await tx.recipientCapacity.upsert({
          where: {
            recipientId_unit: {
              recipientId: recipientOrgId,
              unit: cap.unit,
            },
          },
          update: {
            maxPerDay: cap.maxPerDay,
          },
          create: {
            recipientId: recipientOrgId,
            unit: cap.unit,
            maxPerDay: cap.maxPerDay,
          },
        });
      }

      return tx.recipientCapacity.findMany({
        where: { recipientId: recipientOrgId },
      });
    });
  }

  async updateCategories(recipientOrgId, categories) {
    const profile = await prisma.recipientProfile.findUnique({
      where: { organisationId: recipientOrgId },
    });

    if (!profile) {
      throw new NotFoundError('Recipient profile not found');
    }

    return await prisma.$transaction(async (tx) => {
      // Clear existing categories and re-create
      await tx.recipientCategory.deleteMany({
        where: { recipientId: recipientOrgId },
      });

      for (const cat of categories) {
        await tx.recipientCategory.create({
          data: {
            recipientId: recipientOrgId,
            categoryId: cat.categoryId,
            preferred: cat.preferred,
          },
        });
      }

      return tx.recipientCategory.findMany({
        where: { recipientId: recipientOrgId },
        include: { category: true },
      });
    });
  }

  async updateSettings(recipientOrgId, settings) {
    const profile = await prisma.recipientProfile.findUnique({
      where: { organisationId: recipientOrgId },
    });

    if (!profile) {
      throw new NotFoundError('Recipient profile not found');
    }

    return await prisma.recipientProfile.update({
      where: { organisationId: recipientOrgId },
      data: settings,
      include: {
        capacities: true,
        categories: {
          include: { category: true },
        },
      },
    });
  }
}

export const recipientsService = new RecipientsService();
export default recipientsService;
