const mongoose = require("mongoose");

const disputeSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking" },
  raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  reason: String,
  status: {
    type: String,
    enum: ["open", "resolved"],
    default: "open"
  }
}, { timestamps: true });

module.exports = mongoose.model("Dispute", disputeSchema);
