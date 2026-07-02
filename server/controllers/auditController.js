const AuditLog = require("../models/AuditLog");

exports.getLogs = async (req, res, next) => {
  try {
    if (req.role !== "admin" && req.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Access denied.",
      });
    }

    const { limit = 100 } = req.query;
    const logs = await AuditLog.find()
      .populate("userId", "name role")
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      logs,
    });
  } catch (err) {
    next(err);
  }
};
