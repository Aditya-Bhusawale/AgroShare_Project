const mongoose = require("mongoose");

const farmerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  cropType: String,
  landType: String,
  location: String
});

module.exports = mongoose.model("FarmerProfile", farmerProfileSchema);
