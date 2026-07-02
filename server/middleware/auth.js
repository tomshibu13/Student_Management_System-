
const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function auth(req, res, next) {
  const authHeader = req.headers.authorization;

  // Check if Authorization header exists
  if (
    !authHeader ||
    !authHeader.startsWith("Bearer ")
  ) {
    return res.status(401).json({
      success: false,
      message:
        "Access denied. No authentication token provided.",
    });
  }

  try {
    // Extract token
    const token = authHeader.split(" ")[1];

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "super_secret_session_key_2026"
    );

    // Fetch user to verify status
    const user = await User.findById(decoded.id);
    if (!user || user.status === "Inactive") {
      return res.status(403).json({
        success: false,
        message: "Your account is deactivated or not found.",
      });
    }

    // Store user information in request
    req.userId = decoded.id;
    req.role = decoded.role;

    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message:
        "Invalid session token. Please log in again.",
    });
  }
}

module.exports = auth;
