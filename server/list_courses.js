const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Course = require("./models/Course");

async function main() {
  await connectDB();
  const courses = await Course.find();
  console.log("=== COURSES IN DATABASE ===");
  if (courses.length === 0) {
    console.log("No courses found in database.");
  } else {
    courses.forEach(c => {
      console.log(`- Code: ${c.courseCode}, Name: ${c.courseName}, ID: ${c._id}`);
    });
  }
  await mongoose.disconnect();
}

main().catch(console.error);
