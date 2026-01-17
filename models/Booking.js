const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",       // ✅ correct
    required: true
  },

  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",       // ✅ FIXED HERE
    required: true
  },

  equipmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Equipment",
    required: true
  },

  startTime: Date,
  endTime: Date,
  totalHours: Number,
  pricePerHour: Number,
  totalAmount: Number,
  paymentMethod: String

}, { timestamps: true });

module.exports = mongoose.model("Booking", bookingSchema);
