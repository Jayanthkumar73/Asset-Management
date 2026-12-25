const express = require("express");
const mongoose = require("mongoose");
const UpcomingAsset = require("../models/Upcoming.js");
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

// GET all upcoming assets
router.get("/", async (req, res) => {
  try {
    const { limit, skip } = parsePagination(req.query);
    const assets = await UpcomingAsset.find().sort({ createdAt: -1 }).skip(skip).limit(limit);
    return res.status(200).json(assets);
  } catch (err) {
    return sendError(res, err, "Failed to fetch upcoming assets");
  }
});

// POST new upcoming asset
router.post("/", async (req, res) => {
  try {
    const assetType = toTrimmedString(req.body?.assetType);
    const assetName = toTrimmedString(req.body?.assetName);
    const assetModelId = toTrimmedString(req.body?.assetModelId);
    const dealer = toTrimmedString(req.body?.dealer);
    const warrantyDate = req.body?.warrantyDate ? new Date(req.body.warrantyDate) : null;

    if (!assetType || !assetName || !assetModelId || !dealer) {
      return res.status(400).json({
        error: "assetType, assetName, assetModelId, and dealer are required",
      });
    }

    if (!warrantyDate || Number.isNaN(warrantyDate.getTime())) {
      return res.status(400).json({ error: "warrantyDate must be a valid date" });
    }

    const asset = new UpcomingAsset({
      assetType,
      assetName,
      assetModelId,
      dealer,
      warrantyDate,
    });

    const newAsset = await asset.save();
    return res.status(201).json(newAsset);
  } catch (err) {
    return sendError(res, err, "Failed to add upcoming asset");
  }
});

// DELETE upcoming asset by id
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid asset ID" });
  }

  try {
    const deleted = await UpcomingAsset.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: "Upcoming asset not found" });
    }
    return res.status(200).json({ message: "Upcoming asset deleted", asset: deleted });
  } catch (err) {
    return sendError(res, err, "Failed to delete upcoming asset");
  }
});

module.exports = router;
