import prisma from '../../db/prisma.js';
import { NotFoundError } from '../../utils/errors.js';

/**
 * Creates an in-app notification for a user.
 */
export const createNotification = async ({
  userId,
  type,
  title,
  body,
  linkPath = null,
  tx = prisma,
}) => {
  return await tx.notification.create({
    data: {
      userId,
      type,
      title,
      body,
      linkPath,
    },
  });
};

/**
 * Lists notifications for a given user with unread count and pagination.
 */
export const listUserNotifications = async (userId, query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  const unreadOnly = query.unreadOnly === 'true';

  const where = { userId };
  if (unreadOnly) {
    where.readAt = null;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
};

/**
 * Marks a single notification as read.
 */
export const markNotificationAsRead = async (notificationId, userId) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification || notification.userId !== userId) {
    throw new NotFoundError('Notification not found');
  }

  if (notification.readAt) {
    return notification;
  }

  return await prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });
};

/**
 * Marks all unread notifications for a user as read.
 */
export const markAllNotificationsAsRead = async (userId) => {
  const now = new Date();
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      readAt: null,
    },
    data: {
      readAt: now,
    },
  });

  return { count: result.count, markedAt: now.toISOString() };
};
