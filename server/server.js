require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const auditRoutes = require("./routes/auditRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const auth = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");

const courseRoutes = require(
  "./routes/courseRoutes"
);

// Connect Database
connectDB();

const app = express();   // <-- app is created here
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/students", auth, studentRoutes);
app.use("/api/audit-logs", auth, auditRoutes);
app.use("/api/notifications", auth, notificationRoutes);
app.use("/uploads", express.static(require("path").join(__dirname, "uploads")));

// Home Route
app.get("/", (req, res) => {
  res.send("MERN Student Management API is online and fully functional.");
});

// Error Handler
app.use(errorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`Express MERN server running in dev mode on port ${PORT}`);
});

app.use(
  "/api/courses",
  auth,
  courseRoutes
);

const teacherRoutes = require(
  "./routes/teacherRoutes"
);

app.use(
  "/api/teachers",
  teacherRoutes
);