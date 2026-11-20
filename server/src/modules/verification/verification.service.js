import prisma from '../../db/prisma.js';
import { NotFoundError, ForbiddenError } from '../../utils/errors.js';

export class VerificationService {
  async submitVerification(orgId, data) {
    if (!orgId) {
      throw new ForbiddenError('User does not belong to an organisation');
    }

    const org = await prisma.organisation.findUnique({
      where: { id: orgId },
    });

    if (!org) {
      throw new NotFoundError('Organisation not found');
    }

    return await prisma.$transaction(async (tx) => {
      // Create new verification submission
      const record = await tx.verificationRecord.create({
        data: {
          orgId,
          submitted: {
            ...data,
            submittedAt: new Date().toISOString(),
          },
          status: 'PENDING',
        },
      });

      // Update org's status to PENDING and update registration/fssai if provided
      await tx.organisation.update({
        where: { id: orgId },
        data: {
          verificationStatus: 'PENDING',
          ...(data.registrationNumber ? { registrationNumber: data.registrationNumber } : {}),
          ...(data.fssaiNumber ? { fssaiNumber: data.fssaiNumber } : {}),
        },
      });

      return record;
    });
  }

  async getVerificationQueue(status = 'PENDING') {
    return prisma.verificationRecord.findMany({
      where: status ? { status } : {},
      include: {
        org: {
          include: {
            users: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                role: true,
              },
            },
            donorProfile: true,
            recipientProfile: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async processDecision(verificationId, adminId, { decision, note }) {
    const record = await prisma.verificationRecord.findUnique({
      where: { id: verificationId },
      include: { org: { include: { users: true } } },
    });

    if (!record) {
      throw new NotFoundError('Verification record not found');
    }

    return await prisma.$transaction(async (tx) => {
      // 1. Update verification record
      const updatedRecord = await tx.verificationRecord.update({
        where: { id: verificationId },
        data: {
          status: decision,
          reviewedById: adminId,
          reviewedAt: new Date(),
          reviewNote: note,
        },
      });

      // 2. Update organisation status
      const updatedOrg = await tx.organisation.update({
        where: { id: record.orgId },
        data: {
          verificationStatus: decision,
          verifiedAt: decision === 'VERIFIED' ? new Date() : null,
        },
      });

      // 3. Log AdminAction audit record
      await tx.adminAction.create({
        data: {
          adminId,
          action: `VERIFICATION_${decision}`,
          targetType: 'ORGANISATION',
          targetId: record.orgId,
          reason: note,
        },
      });

      // 4. Create in-app notifications for organisation users
      for (const u of record.org.users) {
        await tx.notification.create({
          data: {
            userId: u.id,
            type: 'VERIFICATION_DECISION',
            title: `Organisation Verification: ${decision}`,
            body: decision === 'VERIFIED'
              ? 'Congratulations! Your organisation has been verified by the FoodBridge administration team.'
              : `Your organisation verification was marked ${decision}. Reason: ${note}`,
            linkPath: '/profile',
          },
        });
      }

      return { record: updatedRecord, organisation: updatedOrg };
    });
  }
}

export const verificationService = new VerificationService();
export default verificationService;
