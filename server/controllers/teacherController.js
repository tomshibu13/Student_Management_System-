const Teacher = require("../models/Teacher");
const User = require("../models/User");
const bcrypt = require("bcryptjs");

// GET ALL TEACHERS
exports.getAll = async (
  req,
  res
) => {
  try {
    const teachers =
      await Teacher.find().populate("courses");

    res.status(200).json({
      success: true,
      teachers,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// CREATE TEACHER
exports.create = async (req, res) => {
  try {
    const { name, email, phone, department, designation } = req.body;

    if (!email || !name) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required"
      });
    }

    const emailExists = await Teacher.findOne({ email: email.toLowerCase() });
    if (emailExists) {
      return res.status(400).json({
        success: false,
        message: "A teacher with this email already exists"
      });
    }

    // Auto-increment Teacher ID
    const lastTeacher = await Teacher.findOne().sort({ createdAt: -1 });
    let teacherId = "TCH-1001";
    if (lastTeacher && lastTeacher.teacherId) {
      const match = lastTeacher.teacherId.match(/TCH-(\d+)/);
      if (match) {
        const lastNum = parseInt(match[1], 10);
        teacherId = `TCH-${lastNum + 1}`;
      }
    }

    const teacher = await Teacher.create({
      teacherId,
      name,
      email: email.toLowerCase(),
      phone,
      department,
      designation,
      courses: req.body.courses || []
    });

    const defaultPassword = `${teacherId}@123`;
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: "teacher",
      mustChangePassword: true
    });

    res.status(201).json({
      success: true,
      teacher,
      defaultPassword
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// UPDATE TEACHER
exports.update = async (
  req,
  res
) => {
  try {
    const teacher =
      await Teacher.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
        }
      ).populate("courses");

    if (teacher && req.body.status) {
      await User.findOneAndUpdate(
        { email: teacher.email },
        { status: req.body.status }
      );
    }

    res.status(200).json({
      success: true,
      teacher,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// DELETE TEACHER
exports.remove = async (
  req,
  res
) => {
  try {
    const teacher =
      await Teacher.findById(
        req.params.id
      );

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message:
          "Teacher not found",
      });
    }

    await User.deleteOne({
      email: teacher.email,
    });

    await Teacher.findByIdAndDelete(
      req.params.id
    );

    res.status(200).json({
      success: true,
      message:
        "Teacher deleted",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};