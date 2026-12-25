const mongoose = require("mongoose");

const dealerSchema = new mongoose.Schema(
  {
    dealerName: { type: String, required: true, trim: true, maxlength: 150 },
    dealerId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 100,
    },
    assetModelId: { type: String, required: true, trim: true, maxlength: 100 },
    entryDate: { type: Date, default: Date.now },
    assetsSupplied: [{ type: mongoose.Schema.Types.ObjectId, ref: "Asset" }],
  },
  { timestamps: true }
);

const Dealer = mongoose.model("Dealer", dealerSchema);

module.exports = Dealer;
