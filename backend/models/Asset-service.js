const mongoose = require("mongoose");

const AssetServiceSchema = new mongoose.Schema(
  {
    assetName: { type: String, required: true, trim: true, maxlength: 150 },
    assetType: { type: String, required: true, trim: true, maxlength: 100 },
    assetModelId: { type: String, required: true, trim: true, maxlength: 100 },
    dealer: { type: String, required: true, trim: true, maxlength: 150 },
    warrantyDate: { type: Date, required: true },
    repairSentDate: { type: Date, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AssetService", AssetServiceSchema);
