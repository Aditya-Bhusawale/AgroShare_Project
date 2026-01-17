const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.ATLAS_DB);
    console.log("MongoDB connected (local)");
  } catch (err) {
    console.log("DB connection error:", err.message);
  }
};

module.exports = connectDB;