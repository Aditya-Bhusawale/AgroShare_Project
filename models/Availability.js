const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema({
  equipmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Equipment" },
  date: Date,
  startTime: String,
  endTime: String
});

module.exports = mongoose.model("Availability", availabilitySchema);
