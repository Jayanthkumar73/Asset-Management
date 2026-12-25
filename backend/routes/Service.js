const express = require("express");
const mongoose = require("mongoose");
const AssetService = require("../models/Asset-service");
const Dealer = require("../models/Dealers");
const { sendError } = require("../middleware/security");

const router = express.Router();

const parsePagination = (query) => {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 500) : 100;
  return { limit, skip: (page - 1) * limit };
};

const toTrimmedString = (value) => (typeof value === "string" ? value.trim() : "");

// Get combined asset + dealer data
router.get("/assetservice", async (req, res) => {
  try {
    const { limit, skip } = parsePagination(req.query);
    const [assets, dealers] = await Promise.all([
      AssetService.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Dealer.find().lean(),
    ]);

    const dealerMap = new Map();
    for (const d of dealers) {
      if (d.dealerName && !dealerMap.has(d.dealerName)) {
        dealerMap.set(d.dealerName, d);
      }
    }

    const enrichedAssets = assets.map((asset) => {
      const matchedDealer = dealerMap.get(asset.dealer);

      return {
        id: asset._id,
        assetName: asset.assetName,
        assetType: asset.assetType,
        assetModelId: asset.assetModelId,
        warrantyDate: asset.warrantyDate ? new Date(asset.warrantyDate).toISOString().split("T")[0] : null,
        repairSentDate: asset.repairSentDate ? new Date(asset.repairSentDate).toISOString().split("T")[0] : null,
        dealer: asset.dealer,
        dealerId: matchedDealer ? matchedDealer.dealerId : "N/A",
        entryDate: matchedDealer?.entryDate
          ? new Date(matchedDealer.entryDate).toISOString().split("T")[0]
          : "N/A",
      };
    });

    return res.status(200).json(enrichedAssets);
  } catch (error) {
    return sendError(res, error, "Failed to fetch asset data");
  }
});

// Delete asset
router.delete("/assetservice/model/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid asset ID" });
  }

  try {
    const deleted = await AssetService.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: "Asset not found" });
    }
    return res.status(200).json(deleted);
  } catch (error) {
    return sendError(res, error, "Failed to delete asset");
  }
});

// Update asset
router.put("/assets/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid asset ID" });
  }

  const updateFields = {};
  const stringFields = ["assetName", "assetType", "assetModelId", "dealer"];
  for (const field of stringFields) {
    if (req.body?.[field] !== undefined) {
      const value = toTrimmedString(req.body[field]);
      if (!value) {
        return res.status(400).json({ error: `${field} must be a non-empty string` });
      }
      updateFields[field] = value;
    }
  }

  const dateFields = ["warrantyDate", "repairSentDate"];
  for (const field of dateFields) {
    if (req.body?.[field] !== undefined) {
      const date = new Date(req.body[field]);
      if (Number.isNaN(date.getTime())) {
        return res.status(400).json({ error: `${field} must be a valid date` });
      }
      updateFields[field] = date;
    }
  }

  if (Object.keys(updateFields).length === 0) {
    return res.status(400).json({ error: "No valid fields provided for update" });
  }

  try {
    const updatedAsset = await AssetService.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, runValidators: true }
    );
    if (!updatedAsset) {
      return res.status(404).json({ error: "Asset not found" });
    }
    return res.status(200).json(updatedAsset);
  } catch (error) {
    return sendError(res, error, "Failed to update asset");
  }
});

module.exports = router;
