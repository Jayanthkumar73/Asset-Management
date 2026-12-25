const mongoose = require("mongoose");

const AssetSchema = new mongoose.Schema(
  {
    assetType: { type: String, required: true, trim: true, maxlength: 100 },
    assetName: { type: String, required: true, trim: true, maxlength: 150 },
    assetModelId: { type: String, required: true, trim: true, maxlength: 100 },
    repairThreshold: { type: Number, required: true, min: 0 },
    dealer: { type: String, required: true, trim: true, maxlength: 150 },
    quantity: { type: Number, required: true, min: 0 },
    issueDate: { type: Date, required: true },
    warrantyDate: { type: Date, required: true },
    costPerUnit: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Asset", AssetSchema);
