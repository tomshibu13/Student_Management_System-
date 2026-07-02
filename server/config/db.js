const mongoose = require("mongoose");

async function connectDB() {
  try {
    const mongoUri =
      process.env.MONGO_URI ||
      "mongodb://127.0.0.1:27017/student_management";

    console.log("Connecting Mongoose to Database...");

    const conn = await mongoose.connect(mongoUri);

    console.log(
      `MERN Mongoose active on host: ${conn.connection.host}/${conn.connection.name}`
    );
  } catch (err) {
    console.error(`Database connection failure: ${err.message}`);
    process.exit(1);
  }
}

module.exports = connectDB;