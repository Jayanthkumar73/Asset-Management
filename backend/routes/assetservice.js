const express = require("express");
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

const parseValidDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// Add new asset service record
router.post("/add", async (req, res) => {
  try {
    const assetName = toTrimmedString(req.body?.assetName);
    const assetType = toTrimmedString(req.body?.assetType);
    const assetModelId = toTrimmedString(req.body?.assetModelId);
    const dealer = toTrimmedString(req.body?.dealer);
    const warrantyDate = parseValidDate(req.body?.warrantyDate);
    const repairSentDate = parseValidDate(req.body?.repairSentDate);

    if (!assetName || !assetType || !assetModelId || !dealer) {
      return res.status(400).json({ error: "All fields are required" });
    }

    if (!warrantyDate || !repairSentDate) {
      return res.status(400).json({
        error: "warrantyDate and repairSentDate must be valid dates",
      });
    }

    const newAsset = new AssetService({
      assetName,
      assetType,
      assetModelId,
      dealer,
      warrantyDate,
      repairSentDate,
    });

    const savedAsset = await newAsset.save();
    return res.status(201).json({
      message: "Asset service added successfully",
      asset: savedAsset,
    });
  } catch (error) {
    return sendError(res, error, "Failed to add asset service");
  }
});

// Delete asset service record by assetModelId
router.delete("/model/:assetModelId", async (req, res) => {
  const assetModelId = toTrimmedString(req.params.assetModelId);
  if (!assetModelId || assetModelId.length > 120) {
    return res.status(400).json({ error: "Invalid assetModelId" });
  }

  try {
    const result = await AssetService.deleteOne({ assetModelId });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Asset not found with given assetModelId" });
    }

    return res.status(200).json({ message: "Asset deleted based on assetModelId" });
  } catch (err) {
    return sendError(res, err, "Failed to delete asset service");
  }
});

// Get combined asset service + dealer data
router.get("/newassetservice", async (req, res) => {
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
    console.error("Error in GET /newassetservice:", error.message);
    return sendError(res, error, "Failed to fetch asset service data");
  }
});

module.exports = router;
