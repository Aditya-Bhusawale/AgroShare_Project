const mongoose = require("mongoose");

const adminLogSchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  action: String
}, { timestamps: true });

module.exports = mongoose.model("AdminLog", adminLogSchema);
