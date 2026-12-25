const express = require("express");
const mongoose = require("mongoose");
const UpcomingAsset = require("../models/Upcoming.js");
const WarehouseAsset = require("../models/warehouse.js");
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

// Get all assets in the warehouse
router.get("/", async (req, res) => {
  try {
    const { limit, skip } = parsePagination(req.query);
    const assets = await WarehouseAsset.find().sort({ createdAt: -1 }).skip(skip).limit(limit);
    return res.status(200).json(assets);
  } catch (err) {
    return sendError(res, err, "Failed to fetch warehouse assets");
  }
});

// Move asset from upcoming to warehouse
router.post("/", async (req, res) => {
  const id = req.body?._id;
  if (!id || !mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "A valid upcoming asset _id is required" });
  }

  let deletedUpcoming = null;
  try {
    const existing = await UpcomingAsset.findById(id).lean();
    if (!existing) {
      return res.status(404).json({ error: "Asset not found in upcoming assets" });
    }

    const assetType = toTrimmedString(existing.assetType) || toTrimmedString(req.body?.assetType);
    const assetName = toTrimmedString(existing.assetName) || toTrimmedString(req.body?.assetName);
    const assetModelId =
      toTrimmedString(existing.assetModelId) || toTrimmedString(req.body?.assetModelId);
    const dealer = toTrimmedString(existing.dealer) || toTrimmedString(req.body?.dealer);
    const rawWarrantyDate = existing.warrantyDate || req.body?.warrantyDate;
    const warrantyDate = rawWarrantyDate ? new Date(rawWarrantyDate) : null;

    if (!assetType || !assetName || !assetModelId || !dealer) {
      return res.status(400).json({
        error: "assetType, assetName, assetModelId, and dealer are required",
      });
    }

    if (!warrantyDate || Number.isNaN(warrantyDate.getTime())) {
      return res.status(400).json({ error: "warrantyDate must be a valid date" });
    }

    deletedUpcoming = await UpcomingAsset.findByIdAndDelete(id).lean();
    if (!deletedUpcoming) {
      return res.status(404).json({ error: "Asset not found in upcoming assets" });
    }

    try {
      const newAsset = await WarehouseAsset.create({
        assetType,
        assetName,
        assetModelId,
        dealer,
        warrantyDate,
      });
      return res.status(201).json(newAsset);
    } catch (saveError) {
      // Roll back the deleted upcoming asset so no data is lost
      await UpcomingAsset.collection.insertOne(deletedUpcoming);
      deletedUpcoming = null;
      throw saveError;
    }
  } catch (err) {
    return sendError(res, err, "Failed to move asset to warehouse");
  }
});

module.exports = router;
