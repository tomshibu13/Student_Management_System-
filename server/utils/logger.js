const AuditLog = require("../models/AuditLog");

exports.logActivity = async ({ req, userId, userEmail, action, description }) => {
  try {
    let finalUserId = userId;
    let finalUserEmail = userEmail;
    let ip = "unknown";

    if (req) {
      finalUserId = finalUserId || req.userId;
      if (!finalUserEmail && req.userId) {
        const User = require("../models/User");
        const user = await User.findById(req.userId);
        if (user) finalUserEmail = user.email;
      }
      ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
    }

    await AuditLog.create({
      userId: finalUserId,
      userEmail: finalUserEmail || "anonymous",
      action,
      description,
      ipAddress: ip,
    });
  } catch (err) {
    console.error("Error writing audit log:", err);
  }
};
