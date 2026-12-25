const mongoose = require("mongoose");

const upcomingAssetSchema = new mongoose.Schema(
  {
    assetType: { type: String, required: true, trim: true, maxlength: 100 },
    assetName: { type: String, required: true, trim: true, maxlength: 150 },
    assetModelId: { type: String, required: true, trim: true, maxlength: 100 },
    dealer: { type: String, required: true, trim: true, maxlength: 150 },
    warrantyDate: { type: Date, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("UpcomingAsset", upcomingAssetSchema);
