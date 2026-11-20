import * as notificationsService from './notifications.service.js';

export const listNotifications = async (req, res, next) => {
  try {
    const result = await notificationsService.listUserNotifications(req.user.id, req.query);
    res.status(200).json({
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const notification = await notificationsService.markNotificationAsRead(req.params.id, req.user.id);
    res.status(200).json({
      message: 'Notification marked as read',
      data: { notification },
    });
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    const result = await notificationsService.markAllNotificationsAsRead(req.user.id);
    res.status(200).json({
      message: 'All notifications marked as read',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
