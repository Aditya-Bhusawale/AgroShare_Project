const mongoose = require("mongoose");
// const Review = require("./review");

const Schema = mongoose.Schema;

const equipmentSchema = new Schema(
  {
    /* =====================
       BASIC INFO
    ====================== */
    title: {
      type: String,
      required: true
    },

    description: {
      type: String
    },

    /* =====================
       IMAGE (Cloudinary / Local)
    ====================== */
    image: {
      url: String,
      filename: String
    },

    images: [String], // optional: for multiple images (can remove if not needed)

    /* =====================
       PRICING
    ====================== */
    pricing: {
      perHour: {
        type: Number,
        required: true
      },
      perDay: {
        type: Number
      }
    },

    /* =====================
       LOCATION
    ====================== */
    location: {
      city: {
        type: String,
        required: true
      },
      latitude: Number,
      longitude: Number
    },

    /* =====================
       EQUIPMENT CATEGORY
    ====================== */
    equipmentType: {
      type: String,
      required: true,
      enum: [
        "Land Preparation",
        "Sowing & Planting",
        "Irrigation",
        "Crop Protection",
        "Harvesting",
        "Post Harvest",
        "Transportation",
        "Dairy & Livestock",
        "Horticulture",
        "Smart Equipment"
      ]
    },

    /* =====================
       OWNER
    ====================== */
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    /* =====================
       STATUS
    ====================== */
    status: {
      type: String,
      enum: ["available", "booked"],
      default: "available"
    },
    // models/Equipment.js
        likes: {
        type: Number,
        default: 0
        },
        likedBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
        }]
,

    /* =====================
       REVIEWS
    ====================== */
    reviews: [
      {
        type: Schema.Types.ObjectId,
        ref: "Review"
      }
    ]
  },
  { timestamps: true }
);

/* =====================
   CASCADE DELETE REVIEWS
===================== */
equipmentSchema.post("findOneAndDelete", async function (equipment) {
  if (equipment) {
    await Review.deleteMany({
      _id: { $in: equipment.reviews }
    });
  }
});

module.exports = mongoose.model("Equipment", equipmentSchema);
