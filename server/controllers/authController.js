const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { logActivity } = require("../utils/logger");

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || "super_secret_session_key_2026",
    { expiresIn: "1d" }
  );
};

// ===============================
// Register User
// POST /api/auth/register
// ===============================
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required",
      });
    }

    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "User with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || "student",
      mustChangePassword: false,
    });

    await logActivity({
      userId: user._id,
      userEmail: user.email,
      action: "REGISTER",
      description: `User '${user.name}' registered successfully as ${user.role}.`,
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword || false,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ===============================
// Login User
// POST /api/auth/login
// ===============================
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Both email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid credentials. Incorrect email or password.",
      });
    }

    if (user.status === "Inactive") {
      return res.status(403).json({
        message: "Your account is deactivated. Please contact administration.",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid credentials. Incorrect email or password.",
      });
    }

    const token = generateToken(user);

    await logActivity({
      userId: user._id,
      userEmail: user.email,
      action: "LOGIN",
      description: `User '${user.name}' logged in successfully as ${user.role}.`,
    });

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword:
          user.mustChangePassword || false,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ===============================
// Get Logged In User Profile
// GET /api/auth/profile
// ===============================
exports.getProfile = async (
  req,
  res,
  next
) => {
  try {
    const user = await User.findById(
      req.userId
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User account not found",
      });
    }

    if (user.status === "Inactive") {
      return res.status(403).json({
        message: "Your account is deactivated.",
      });
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword:
          user.mustChangePassword || false,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ===============================
// Change Password
// PUT /api/auth/change-password
// ===============================
exports.changePassword = async (
  req,
  res,
  next
) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        message: "Password is required",
      });
    }

    const hashedPassword =
      await bcrypt.hash(password, 10);

    await User.findByIdAndUpdate(
      req.userId,
      {
        password: hashedPassword,
        mustChangePassword: false,
      },
      {
        new: true,
      }
    );

    res.status(200).json({
      success: true,
      message:
        "Password changed successfully",
    });
  } catch (err) {
    next(err);
  }
};

// GET ALL USERS (Admin/Super Admin only)
exports.getUsers = async (req, res, next) => {
  try {
    const { role } = req.query;
    const query = {};
    if (role) {
      query.role = role;
    }
    const users = await User.find(query).select("-password").sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      users
    });
  } catch (err) {
    next(err);
  }
};

// CREATE USER (Admin/Super Admin only)
exports.createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, and role are required"
      });
    }

    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "A user with this email already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      mustChangePassword: false
    });

    await logActivity({
      req,
      action: "CREATE_USER",
      description: `Superadmin/Admin created new user ${user.name} with role ${user.role}.`
    });

    res.status(201).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
};

// UPDATE USER
exports.updateUser = async (req, res, next) => {
  try {
    const { name, email, role, password } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email.toLowerCase();
    if (role) updateData.role = role;
    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true }).select("-password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    await logActivity({
      req,
      action: "UPDATE_USER",
      description: `Superadmin/Admin updated user ${user.name} (Role: ${user.role}).`
    });

    res.status(200).json({
      success: true,
      user
    });
  } catch (err) {
    next(err);
  }
};

// DELETE USER
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    await logActivity({
      req,
      action: "DELETE_USER",
      description: `Superadmin/Admin deleted user ${user.name} (Role: ${user.role}).`
    });

    res.status(200).json({
      success: true,
      message: "User deleted successfully"
    });
  } catch (err) {
    next(err);
  }
};