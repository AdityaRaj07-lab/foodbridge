import prisma from '../../db/prisma.js';
import { NotFoundError } from '../../utils/errors.js';

export class OrganisationsService {
  async getMe(orgId) {
    if (!orgId) {
      throw new NotFoundError('User does not belong to an organisation');
    }

    const org = await prisma.organisation.findUnique({
      where: { id: orgId },
      include: {
        donorProfile: true,
        recipientProfile: {
          include: {
            capacities: true,
            categories: {
              include: { category: true },
            },
          },
        },
        verifications: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!org) {
      throw new NotFoundError('Organisation not found');
    }

    return org;
  }

  async updateMe(orgId, data) {
    if (!orgId) {
      throw new NotFoundError('User does not belong to an organisation');
    }

    const { typicalSurplus, pickupHours, ...orgData } = data;

    return await prisma.$transaction(async (tx) => {
      const updatedOrg = await tx.organisation.update({
        where: { id: orgId },
        data: orgData,
        include: {
          donorProfile: true,
          recipientProfile: {
            include: {
              capacities: true,
              categories: {
                include: { category: true },
              },
            },
          },
        },
      });

      if ((typicalSurplus !== undefined || pickupHours !== undefined) && updatedOrg.donorProfile) {
        await tx.donorProfile.update({
          where: { organisationId: orgId },
          data: {
            ...(typicalSurplus !== undefined ? { typicalSurplus } : {}),
            ...(pickupHours !== undefined ? { pickupHours } : {}),
          },
        });
      }

      return tx.organisation.findUnique({
        where: { id: orgId },
        include: {
          donorProfile: true,
          recipientProfile: {
            include: {
              capacities: true,
              categories: {
                include: { category: true },
              },
            },
          },
        },
      });
    });
  }
}

export const organisationsService = new OrganisationsService();
export default organisationsService;
