import prisma from '../../db/prisma.js';
import { NotFoundError, ValidationError } from '../../utils/errors.js';

/**
 * Creates an issue report (e.g. UNSAFE_FOOD, NO_SHOW).
 * Section 6.5 & Section 14 Item 11: Unsafe food report creates an admin notification and issue.
 */
export const createReport = async (reporterUser, data) => {
  const { requestId, listingId, type, description } = data;

  if (requestId) {
    const req = await prisma.donationRequest.findUnique({ where: { id: requestId } });
    if (!req) throw new NotFoundError('Associated donation request not found');
  }

  if (listingId) {
    const list = await prisma.foodListing.findUnique({ where: { id: listingId } });
    if (!list) throw new NotFoundError('Associated food listing not found');
  }

  const report = await prisma.issueReport.create({
    data: {
      reportedById: reporterUser.id,
      requestId,
      listingId,
      type,
      description,
      status: 'OPEN',
    },
    include: {
      reportedBy: { select: { id: true, fullName: true, role: true, email: true } },
    },
  });

  // If UNSAFE_FOOD, dispatch high-priority notification to all administrators
  if (type === 'UNSAFE_FOOD') {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true },
    });

    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          type: 'UNSAFE_FOOD_ALERT',
          title: 'URGENT: Unsafe Food Report Filed',
          body: `Critical: Unsafe food reported by ${reporterUser.fullName}. Immediate triage required.`,
          linkPath: `/admin`,
        },
      });
    }
  }

  return report;
};

/**
 * Lists issue reports with status/type filtering and pagination (Admin only).
 */
export const listReports = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const where = {};
  if (query.status) {
    where.status = query.status;
  }
  if (query.type) {
    where.type = query.type;
  }

  const [reports, total] = await Promise.all([
    prisma.issueReport.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        reportedBy: {
          select: { id: true, fullName: true, email: true, role: true, organisation: true },
        },
        request: {
          include: {
            listing: { select: { id: true, title: true, unit: true, donorOrg: true } },
          },
        },
      },
    }),
    prisma.issueReport.count({ where }),
  ]);

  return {
    reports,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
};

/**
 * Resolves or dismisses an issue report, logging AdminAction and notifying the reporter.
 */
export const resolveReport = async (reportId, adminUser, data) => {
  const { status, resolution } = data;

  const report = await prisma.issueReport.findUnique({
    where: { id: reportId },
    include: { reportedBy: true },
  });

  if (!report) {
    throw new NotFoundError('Issue report not found');
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Update report
    const updated = await tx.issueReport.update({
      where: { id: reportId },
      data: {
        status,
        resolution,
        resolvedAt: ['RESOLVED', 'DISMISSED'].includes(status) ? new Date() : null,
      },
    });

    // 2. Log AdminAction
    await tx.adminAction.create({
      data: {
        adminId: adminUser.id,
        action: `REPORT_${status}`,
        targetType: 'IssueReport',
        targetId: reportId,
        reason: resolution,
      },
    });

    // 3. Notify the reporter
    await tx.notification.create({
      data: {
        userId: report.reportedById,
        type: 'REPORT_RESOLVED',
        title: `Issue Report ${status}`,
        body: `Your issue report regarding ${report.type} has been updated to ${status}. Note: ${resolution}`,
        linkPath: report.requestId ? `/requests/${report.requestId}` : null,
      },
    });

    return updated;
  });
};
