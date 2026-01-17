const mongoose = require("mongoose");

const ownerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  idProof: String,
  verified: { type: Boolean, default: false },
  location: String
});

module.exports = mongoose.model("OwnerProfile", ownerProfileSchema);
