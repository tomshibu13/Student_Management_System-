const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course is required"],
    },

    rollNumber: {
      type: String,
      required: [true, "Roll number is required"],
      unique: true,
      trim: true,
    },

    age: {
      type: Number,
      min: [5, "Age must be at least 5"],
      max: [100, "Age must be less than 100"],
    },

    cgpa: {
      type: Number,
      default: 0.0,
      min: [0, "CGPA cannot be negative"],
      max: [10, "CGPA cannot exceed 10.0"],
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    enrollmentDate: {
      type: Date,
      default: Date.now,
    },

    department: {
      type: String,
      default: "General",
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      trim: true,
    },

    marks: [
      {
        subject: { type: String, required: true },
        score: { type: Number, required: true },
        maxScore: { type: Number, default: 100 },
        examType: { type: String, enum: ["1st Series", "2nd Series"], default: "1st Series" }
      }
    ],

    attendance: [
      {
        date: { type: Date, default: Date.now },
        status: { type: String, enum: ["Present", "Absent", "Late"], default: "Present" }
      }
    ],

    documents: [
      {
        name: { type: String, required: true },
        fileName: { type: String, required: true },
        fileUrl: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now }
      }
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "Student",
  studentSchema
);