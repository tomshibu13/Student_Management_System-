const Student = require("../models/Student");
const Course = require("../models/Course");
const User = require("../models/User");
const Teacher = require("../models/Teacher");
const bcrypt = require("bcryptjs");
const XLSX = require("xlsx");
const { logActivity } = require("../utils/logger");

// ─── CGPA HELPER ──────────────────────────────────────────────────────────────
// For each unique subject, takes the 2nd-Series score if available, else 1st.
// Grade Point = (score / maxScore) × 10. CGPA = mean of all subject GPs.
function computeCGPA(marks) {
  if (!marks || marks.length === 0) return 0;
  const subjectMap = {};
  for (const m of marks) {
    const subKey = m.subject.toLowerCase();
    const gp = (Number(m.score) / Number(m.maxScore || 100)) * 10;
    const series = m.examType || "1st Series";
    if (!subjectMap[subKey] || series === "2nd Series") {
      subjectMap[subKey] = gp;
    }
  }
  const gps = Object.values(subjectMap);
  if (gps.length === 0) return 0;
  const avg = gps.reduce((a, b) => a + b, 0) / gps.length;
  return Math.min(10, Math.round(avg * 100) / 100);
}
// ──────────────────────────────────────────────────────────────────────────────

// GET ALL STUDENTS
exports.getAll = async (req, res, next) => {
  try {
    const { search = "", page = 1, limit = 5, viewAll = "false" } = req.query;

    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skipNum = (pageNum - 1) * limitNum;

    const queryCriteria = search
      ? {
          name: {
            $regex: search,
            $options: "i",
          },
        }
      : {};

    // If the logged in user is a teacher, restrict view to only students in their assigned courses unless viewAll is true
    if (req.role === "teacher" && viewAll !== "true") {
      const user = await User.findById(req.userId);
      if (user) {
        const teacher = await Teacher.findOne({ email: user.email.toLowerCase() });
        if (teacher) {
          queryCriteria.course = { $in: teacher.courses || [] };
        } else {
          queryCriteria.course = { $in: [] };
        }
      } else {
        queryCriteria.course = { $in: [] };
      }
    }

    const [students, totalCount] =
      await Promise.all([
        Student.find(queryCriteria)
          .populate(
            "course",
            "courseCode courseName department subjects"
          )
          .sort({ createdAt: -1 })
          .skip(skipNum)
          .limit(limitNum),

        Student.countDocuments(
          queryCriteria
        ),
      ]);

    res.status(200).json({
      success: true,
      students,
      total: totalCount,
      page: pageNum,
      pages:
        Math.ceil(
          totalCount / limitNum
        ) || 1,
    });
  } catch (err) {
    next(err);
  }
};

// GET SINGLE STUDENT
exports.getOne = async (
  req,
  res,
  next
) => {
  try {
    const student =
      await Student.findById(
        req.params.id
      ).populate(
        "course",
        "courseCode courseName department subjects"
      );

    if (!student) {
      return res.status(404).json({
        success: false,
        message:
          "Student record not found",
      });
    }

    // Teacher authorization check
    if (req.role === "teacher") {
      const user = await User.findById(req.userId);
      const teacher = await Teacher.findOne({ email: user?.email.toLowerCase() });
      const teacherCourses = (teacher?.courses || []).map(cid => cid.toString());
      if (!student.course || !teacherCourses.includes(student.course._id.toString())) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You are not authorized to view this student."
        });
      }
    }

    // --- LAZY CGPA RECALCULATION ---
    // If the student has marks but CGPA is 0 (saved before auto-calc was added),
    // recompute and persist it now so the dashboard reflects the correct value.
    if (student.marks && student.marks.length > 0) {
      const freshCgpa = computeCGPA(student.marks);
      if (student.cgpa !== freshCgpa) {
        student.cgpa = freshCgpa;
        await student.save();
      }
    }
    // --------------------------------

    res.status(200).json({
      success: true,
      student,
    });
  } catch (err) {
    next(err);
  }
};

// CREATE STUDENT
exports.create = async (
  req,
  res,
  next
) => {
  try {
    const {
      name,
      course,
      rollNumber,
      age,
      email,
      phone,
      department,
      cgpa,
    } = req.body;

    if (
      !name ||
      !course ||
      !rollNumber
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, Course and Roll Number are required",
      });
    }

    const existingStudent =
      await Student.findOne({
        rollNumber,
      });

    if (existingStudent) {
      return res.status(400).json({
        success: false,
        message:
          "Roll Number already exists",
      });
    }

    const selectedCourse =
      await Course.findById(course);

    if (!selectedCourse) {
      return res.status(404).json({
        success: false,
        message:
          "Selected course not found",
      });
    }

    const enrolledCount =
      await Student.countDocuments({
        course,
      });

    if (
      enrolledCount >=
      selectedCourse.capacity
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Course capacity reached",
      });
    }

    const studentEmail = email ? email.toLowerCase() : `student.${rollNumber.toLowerCase()}@school.edu`;
    
    const userExists = await User.findOne({ email: studentEmail });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: `A user with the email ${studentEmail} already exists.`,
      });
    }

    const defaultPassword = `${rollNumber}@123`;
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    const student = await Student.create({
      name,
      course,
      rollNumber,
      age,
      email: studentEmail,
      phone,
      department,
      cgpa: cgpa || 0.0,
    });

    await User.create({
      name,
      email: studentEmail,
      password: hashedPassword,
      role: "student",
      mustChangePassword: false,
    });

    await logActivity({
      req,
      action: "CREATE_STUDENT",
      description: `Registered student ${name} with Roll Number ${rollNumber}.`
    });

    res.status(201).json({
      success: true,
      message: "Student registered successfully",
      student,
      defaultPassword,
      email: studentEmail,
    });
  } catch (err) {
    next(err);
  }
};

// UPDATE STUDENT
exports.update = async (
  req,
  res,
  next
) => {
  try {
    const {
      name,
      course,
      rollNumber,
      age,
      email,
      phone,
      department,
      cgpa,
      status,
    } = req.body;

    if (rollNumber) {
      const duplicate =
        await Student.findOne({
          rollNumber,
          _id: {
            $ne: req.params.id,
          },
        });

      if (duplicate) {
        return res.status(400).json({
          success: false,
          message:
            "Roll Number already exists",
        });
      }
    }

    const oldStudent = await Student.findById(req.params.id);
    if (!oldStudent) {
      return res.status(404).json({
        success: false,
        message: "Student record not found",
      });
    }
    const oldEmail = oldStudent.email;

    // Teacher authorization check
    if (req.role === "teacher") {
      const user = await User.findById(req.userId);
      const teacher = await Teacher.findOne({ email: user?.email.toLowerCase() });
      const teacherCourses = (teacher?.courses || []).map(cid => cid.toString());
      if (!oldStudent.course || !teacherCourses.includes(oldStudent.course.toString())) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You are not authorized to update this student."
        });
      }
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      {
        name,
        course,
        rollNumber,
        age,
        email: email ? email.toLowerCase() : oldStudent.email,
        phone,
        department,
        cgpa: cgpa !== undefined ? cgpa : oldStudent.cgpa,
        status: status || oldStudent.status || "Active",
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("course", "courseCode courseName department subjects");

    if (student) {
      await User.findOneAndUpdate(
        { email: oldEmail },
        {
          name: student.name,
          email: student.email,
          status: student.status || "Active",
        }
      );

      await logActivity({
        req,
        action: "UPDATE_STUDENT",
        description: `Updated details of student ${student.name} (Roll: ${student.rollNumber || "N/A"}).`
      });
    }

    res.status(200).json({
      success: true,
      message: "Student updated successfully",
      student,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE STUDENT
exports.remove = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found",
      });
    }

    // Teacher authorization check
    if (req.role === "teacher") {
      const user = await User.findById(req.userId);
      const teacher = await Teacher.findOne({ email: user?.email.toLowerCase() });
      const teacherCourses = (teacher?.courses || []).map(cid => cid.toString());
      if (!student.course || !teacherCourses.includes(student.course.toString())) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You are not authorized to delete this student."
        });
      }
    }

    if (student.email) {
      await User.deleteOne({ email: student.email });
    }
    await Student.findByIdAndDelete(req.params.id);

    await logActivity({
      req,
      action: "DELETE_STUDENT",
      description: `Deleted student ${student.name} (Roll: ${student.rollNumber}).`
    });

    res.status(200).json({
      success: true,
      message:
        "Student deleted successfully",
    });
  } catch (err) {
    next(err);
  }
};

// ADD OR UPDATE STUDENT MARKS
exports.addOrUpdateMarks = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { subject, score, maxScore = 100, examType = "1st Series" } = req.body;

    if (!subject || score === undefined) {
      return res.status(400).json({
        success: false,
        message: "Subject and score are required"
      });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found"
      });
    }

    // Teacher authorization check
    if (req.role === "teacher") {
      const user = await User.findById(req.userId);
      const teacher = await Teacher.findOne({ email: user?.email.toLowerCase() });
      const teacherCourses = (teacher?.courses || []).map(cid => cid.toString());
      if (!student.course || !teacherCourses.includes(student.course.toString())) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You are not authorized to grade this student."
        });
      }
    }

    const markIndex = student.marks.findIndex(
      m => m.subject.toLowerCase() === subject.toLowerCase() &&
           (m.examType || "1st Series").toLowerCase() === examType.toLowerCase()
    );
    if (markIndex > -1) {
      student.marks[markIndex].score = Number(score);
      student.marks[markIndex].maxScore = Number(maxScore);
      student.marks[markIndex].examType = examType;
    } else {
      student.marks.push({ subject, score: Number(score), maxScore: Number(maxScore), examType });
    }

    // Auto-compute CGPA using shared helper
    student.cgpa = computeCGPA(student.marks);

    await student.save();

    await logActivity({
      req,
      action: "UPDATE_GRADE",
      description: `Updated grade for student ${student.name} in subject ${subject}: ${score}/${maxScore} (${examType}). Auto-computed CGPA: ${student.cgpa}.`
    });

    res.status(200).json({
      success: true,
      message: "Student marks updated successfully",
      student
    });
  } catch (err) {
    next(err);
  }
};

// ADD OR UPDATE STUDENT ATTENDANCE
exports.addOrUpdateAttendance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date, status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Attendance status is required"
      });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found"
      });
    }

    // Teacher authorization check
    if (req.role === "teacher") {
      const user = await User.findById(req.userId);
      const teacher = await Teacher.findOne({ email: user?.email.toLowerCase() });
      const teacherCourses = (teacher?.courses || []).map(cid => cid.toString());
      if (!student.course || !teacherCourses.includes(student.course.toString())) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You are not authorized to record attendance for this student."
        });
      }
    }

    const attendanceDate = date ? new Date(date) : new Date();
    const searchDateStr = attendanceDate.toISOString().split('T')[0];

    const attIndex = student.attendance.findIndex(att => {
      return new Date(att.date).toISOString().split('T')[0] === searchDateStr;
    });

    if (attIndex > -1) {
      student.attendance[attIndex].status = status;
    } else {
      student.attendance.push({ date: attendanceDate, status });
    }

    await student.save();

    await logActivity({
      req,
      action: "LOG_ATTENDANCE",
      description: `Logged attendance for student ${student.name} as ${status} on ${searchDateStr}.`
    });

    res.status(200).json({
      success: true,
      message: "Student attendance updated successfully",
      student
    });
  } catch (err) {
    next(err);
  }
};

// GET CURRENT STUDENT PROFILE
exports.getCurrentStudent = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found"
      });
    }

    const student = await Student.findOne({ email: user.email.toLowerCase() }).populate(
      "course",
      "courseCode courseName department subjects"
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Associated student record not found"
      });
    }

    // --- LAZY CGPA RECALCULATION ---
    if (student.marks && student.marks.length > 0) {
      const freshCgpa = computeCGPA(student.marks);
      if (student.cgpa !== freshCgpa) {
        student.cgpa = freshCgpa;
        await student.save();
      }
    }
    // --------------------------------

    res.status(200).json({
      success: true,
      student
    });
  } catch (err) {
    next(err);
  }
};

// import student

exports.importStudents = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an Excel file",
      });
    }

    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);

    // Delete the uploaded temporary file right away to prevent leak
    const fs = require("fs");
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    let imported = 0;
    let skipped = 0;
    const skippedList = [];

    for (const row of rows) {
      try {
        if (!row.rollNumber) {
          skipped++;
          skippedList.push({
            rollNumber: "N/A",
            name: row.name || "N/A",
            reason: "Roll number is missing."
          });
          continue;
        }
        if (!row.name) {
          skipped++;
          skippedList.push({
            rollNumber: row.rollNumber,
            name: "N/A",
            reason: "Name is missing."
          });
          continue;
        }

        const exists = await Student.findOne({
          rollNumber: String(row.rollNumber).trim(),
        });
        if (exists) {
          skipped++;
          skippedList.push({
            rollNumber: row.rollNumber,
            name: row.name,
            reason: "Roll number already exists."
          });
          continue;
        }

        const courseVal = row.course || row.courseCode;
        let courseId = null;
        if (courseVal) {
          const mongoose = require("mongoose");
          if (mongoose.Types.ObjectId.isValid(courseVal)) {
            courseId = courseVal;
          } else {
            // 1. Try to find exact match on courseCode or courseName
            let foundCourse = await Course.findOne({
              $or: [
                { courseCode: String(courseVal).trim() },
                { courseCode: String(courseVal).trim().toUpperCase() },
                { courseName: { $regex: new RegExp(`^${String(courseVal).trim()}$`, "i") } }
              ]
            });

            // 2. If not found, try to find a course where courseCode starts with courseVal (e.g. "MCA" matches "MCA401")
            if (!foundCourse) {
              foundCourse = await Course.findOne({
                courseCode: { $regex: new RegExp(`^${String(courseVal).trim()}`, "i") }
              });
            }

            // 3. If still not found, try to find a course under a department matching courseVal (e.g. "Computer Science" department matches "CSE101")
            if (!foundCourse) {
              foundCourse = await Course.findOne({
                department: { $regex: new RegExp(`^${String(courseVal).trim()}$`, "i") }
              });
            }

            if (foundCourse) {
              courseId = foundCourse._id;
            }
          }
        }

        if (!courseId) {
          skipped++;
          skippedList.push({
            rollNumber: row.rollNumber,
            name: row.name,
            reason: `Course '${courseVal || "missing"}' not found. Please ensure the course code exists.`
          });
          continue;
        }

        // ENFORCE COURSE CAPACITY
        const selectedCourse = await Course.findById(courseId);
        if (selectedCourse) {
          const enrolledCount = await Student.countDocuments({ course: courseId });
          if (enrolledCount >= selectedCourse.capacity) {
            skipped++;
            skippedList.push({
              rollNumber: row.rollNumber,
              name: row.name,
              reason: `Course capacity reached (${selectedCourse.capacity}/${selectedCourse.capacity} enrolled).`
            });
            continue;
          }
        }

        const studentEmail = row.email ? String(row.email).trim().toLowerCase() : `student.${String(row.rollNumber).trim().toLowerCase()}@school.edu`;

        const userExists = await User.findOne({ email: studentEmail });
        if (userExists) {
          skipped++;
          skippedList.push({
            rollNumber: row.rollNumber,
            name: row.name,
            reason: `Email '${studentEmail}' already in use.`
          });
          continue;
        }

        // Create student
        await Student.create({
          name: String(row.name).trim(),
          course: courseId,
          rollNumber: String(row.rollNumber).trim(),
          age: row.age ? Number(row.age) : undefined,
          email: studentEmail,
          phone: row.phone ? String(row.phone).trim() : undefined,
          department: row.department ? String(row.department).trim() : "General",
          cgpa: row.cgpa ? Number(row.cgpa) : 0.0,
        });

        // Create user account
        const defaultPassword = `${String(row.rollNumber).trim()}@123`;
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);
        await User.create({
          name: String(row.name).trim(),
          email: studentEmail,
          password: hashedPassword,
          role: "student",
          mustChangePassword: false,
        });

        imported++;
      } catch (rowErr) {
        skipped++;
        skippedList.push({
          rollNumber: row.rollNumber || "N/A",
          name: row.name || "N/A",
          reason: rowErr.message || "Internal validation failure."
        });
      }
    }

    await logActivity({
      req,
      action: "IMPORT_STUDENTS",
      description: `Bulk imported students from Excel. Total: ${rows.length}, Success: ${imported}, Skipped: ${skipped}.`,
    });

    res.json({
      success: true,
      imported,
      skipped,
      skippedList,
      total: rows.length,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// export student

exports.exportStudents = async (req, res, next) => {
  try {
    const students = await Student.find().populate("course", "courseCode courseName department subjects");

    const data = students.map(s => ({
      name: s.name,
      rollNumber: s.rollNumber,
      course: s.course ? s.course.courseCode : "",
      age: s.age || "",
      email: s.email || "",
      phone: s.phone || "",
      department: s.department || "",
      cgpa: s.cgpa || 0.0
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");

    const filename = `Students_${Date.now()}.xlsx`;
    XLSX.writeFile(workbook, filename);

    await logActivity({
      req,
      action: "EXPORT_STUDENTS",
      description: `Exported student list to Excel format.`,
    });

    res.download(filename, "Students.xlsx", (err) => {
      const fs = require("fs");
      if (fs.existsSync(filename)) {
        fs.unlinkSync(filename);
      }
      if (err) {
        console.error("Download failed:", err);
      }
    });
  } catch (err) {
    next(err);
  }
};

// export template

exports.exportTemplate = async (req, res, next) => {
  try {
    const workbook = XLSX.utils.book_new();
    const templateData = [
      {
        name: "John Doe",
        rollNumber: "CS101-001",
        course: "CS101",
        age: 20,
        email: "john.doe@school.edu",
        phone: "1234567890",
        department: "Computer Science",
        cgpa: 8.5
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Template");

    const filename = `Student_Template_${Date.now()}.xlsx`;
    XLSX.writeFile(workbook, filename);

    res.download(filename, "Student_Template.xlsx", (err) => {
      const fs = require("fs");
      if (fs.existsSync(filename)) {
        fs.unlinkSync(filename);
      }
      if (err) {
        console.error("Template download failed:", err);
      }
    });
  } catch (err) {
    next(err);
  }
};

// upload document
exports.uploadDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded."
      });
    }

    if (!name) {
      const fs = require("fs");
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({
        success: false,
        message: "Document name is required."
      });
    }

    const student = await Student.findById(id);
    if (!student) {
      const fs = require("fs");
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({
        success: false,
        message: "Student record not found."
      });
    }

    const relativeUrl = `/uploads/${req.file.filename}`;

    student.documents.push({
      name,
      fileName: req.file.filename,
      fileUrl: relativeUrl
    });

    await student.save();

    await logActivity({
      req,
      action: "UPLOAD_DOCUMENT",
      description: `Uploaded document "${name}" for student ${student.name}.`
    });

    res.status(200).json({
      success: true,
      message: "Document uploaded successfully.",
      documents: student.documents
    });
  } catch (err) {
    if (req.file && req.file.path) {
      const fs = require("fs");
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    }
    next(err);
  }
};

// delete document
exports.deleteDocument = async (req, res, next) => {
  try {
    const { id, docId } = req.params;

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found."
      });
    }

    const docIndex = student.documents.findIndex(d => d._id.toString() === docId);
    if (docIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Document not found."
      });
    }

    const doc = student.documents[docIndex];
    const fs = require("fs");
    const path = require("path");
    const filePath = path.join(__dirname, "..", "uploads", doc.fileName);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    const docName = doc.name;
    student.documents.splice(docIndex, 1);
    await student.save();

    await logActivity({
      req,
      action: "DELETE_DOCUMENT",
      description: `Deleted document "${docName}" for student ${student.name}.`
    });

    res.status(200).json({
      success: true,
      message: "Document deleted successfully.",
      documents: student.documents
    });
  } catch (err) {
    next(err);
  }
};
