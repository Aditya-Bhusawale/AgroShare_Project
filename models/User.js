const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, unique: true },
  password: { type: String, required: true },
  city: {
    type: String,
    required: true
    },
  role: {
    type: String,
    enum: ["farmer", "owner", "admin"],
    required: true
  },
  status: {
    type: String,
    enum: ["active", "blocked"],
    default: "active"
  }
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
