const Course = require("../models/Course");
const { logActivity } = require("../utils/logger");

// GET ALL COURSES
exports.getAll = async (req, res, next) => {
  try {
    const Student = require("../models/Student");
    const courses = await Course.find();

    const coursesWithCount = await Promise.all(
      courses.map(async (c) => {
        const enrolledCount = await Student.countDocuments({ course: c._id });
        return {
          ...c.toObject(),
          enrolledCount,
        };
      })
    );

    res.status(200).json({
      success: true,
      courses: coursesWithCount,
    });
  } catch (err) {
    next(err);
  }
};

// GET SINGLE COURSE
exports.getOne = async (req, res, next) => {
  try {
    const course = await Course.findById(
      req.params.id
    );

    if (!course) {
      return res.status(404).json({
        message: "Course not found",
      });
    }

    res.status(200).json({
      success: true,
      course,
    });
  } catch (err) {
    next(err);
  }
};

// CREATE COURSE
exports.create = async (req, res, next) => {
  try {
    const {
      courseCode,
      courseName,
      credits,
      capacity,
      department,
      status,
      subjects,
    } = req.body;

    const course = await Course.create({
      courseCode,
      courseName,
      credits,
      capacity,
      department,
      status,
      subjects,
    });

    await logActivity({
      req,
      action: "CREATE_COURSE",
      description: `Created new course ${course.courseName} (Code: ${course.courseCode}, Capacity: ${course.capacity}).`
    });

    res.status(201).json({
      success: true,
      course,
    });
  } catch (err) {
    next(err);
  }
};

// UPDATE COURSE
exports.update = async (req, res, next) => {
  try {
    const updatedCourse =
      await Course.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
          runValidators: true,
        }
      );

    if (updatedCourse) {
      await logActivity({
        req,
        action: "UPDATE_COURSE",
        description: `Updated details of course ${updatedCourse.courseName} (Code: ${updatedCourse.courseCode}).`
      });
    }

    res.status(200).json({
      success: true,
      course: updatedCourse,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE COURSE
exports.remove = async (req, res, next) => {
  try {
    await Course.findByIdAndDelete(
      req.params.id
    );

    await logActivity({
      req,
      action: "DELETE_COURSE",
      description: `Deleted course ID: ${req.params.id}.`
    });

    res.status(200).json({
      success: true,
      message:
        "Course deleted successfully",
    });
  } catch (err) {
    next(err);
  }
};

exports.getActiveCourses = async (
  req,
  res,
  next
) => {
  try {
    const Student = require("../models/Student");
    const courses = await Course.find({
      status: "Active",
    });

    const coursesWithCount = await Promise.all(
      courses.map(async (c) => {
        const enrolledCount = await Student.countDocuments({ course: c._id });
        return {
          ...c.toObject(),
          enrolledCount,
        };
      })
    );

    res.status(200).json({
      success: true,
      courses: coursesWithCount,
    });
  } catch (err) {
    next(err);
  }
};