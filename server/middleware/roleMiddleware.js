function superAdminOnly(
  req,
  res,
  next
) {
  if (req.role !== "superadmin") {
    return res.status(403).json({
      message:
        "Access denied. Super Admin only.",
    });
  }

  next();
}

module.exports = superAdminOnly;