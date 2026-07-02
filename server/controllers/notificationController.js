const Notification = require("../models/Notification");
const { logActivity } = require("../utils/logger");

exports.getNotifications = async (req, res, next) => {
  try {
    const userId = req.userId;
    const role = req.role;

    const query = {
      $or: [
        { recipientRole: "all" },
        { recipientRole: role },
        { recipientId: userId }
      ]
    };

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50);

    const formatted = notifications.map(notif => {
      const isRead = notif.readBy.includes(userId);
      return {
        _id: notif._id,
        message: notif.message,
        type: notif.type,
        sender: notif.sender,
        createdAt: notif.createdAt,
        isRead
      };
    });

    res.status(200).json({
      success: true,
      notifications: formatted
    });
  } catch (err) {
    next(err);
  }
};

exports.createNotification = async (req, res, next) => {
  try {
    if (req.role !== "admin" && req.role !== "superadmin" && req.role !== "teacher") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Access denied."
      });
    }

    const { message, recipientRole = "all", recipientId, type = "info", sender = "System" } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Message is required."
      });
    }

    const notification = await Notification.create({
      recipientRole,
      recipientId: recipientId || undefined,
      message,
      type,
      sender
    });

    await logActivity({
      req,
      action: "SEND_NOTIFICATION",
      description: `Sent notification alert: "${message}" to role: ${recipientRole}.`
    });

    res.status(201).json({
      success: true,
      notification
    });
  } catch (err) {
    next(err);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found."
      });
    }

    if (!notification.readBy.includes(userId)) {
      notification.readBy.push(userId);
      await notification.save();
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read."
    });
  } catch (err) {
    next(err);
  }
};
