const express = require("express");
const mongoose = require("mongoose");
const Dealer = require("../models/Dealers.js");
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

// Add a new dealer
router.post("/add", async (req, res) => {
  try {
    const dealerName = toTrimmedString(req.body?.dealerName);
    const dealerId = toTrimmedString(req.body?.dealerId);
    const assetModelId = toTrimmedString(req.body?.assetModelId);

    if (!dealerName || !dealerId || !assetModelId) {
      return res.status(400).json({
        error: "dealerName, dealerId, and assetModelId are required",
      });
    }

    const dealerData = {
      dealerName,
      dealerId,
      assetModelId,
    };

    if (req.body?.entryDate !== undefined && req.body.entryDate !== null && req.body.entryDate !== "") {
      const entryDate = new Date(req.body.entryDate);
      if (Number.isNaN(entryDate.getTime())) {
        return res.status(400).json({ error: "entryDate must be a valid date" });
      }
      dealerData.entryDate = entryDate;
    }

    if (req.body?.assetsSupplied !== undefined) {
      if (
        !Array.isArray(req.body.assetsSupplied) ||
        !req.body.assetsSupplied.every((id) => mongoose.isValidObjectId(id))
      ) {
        return res.status(400).json({
          error: "assetsSupplied must be an array of valid ObjectIds",
        });
      }
      dealerData.assetsSupplied = req.body.assetsSupplied;
    }

    const newDealer = await Dealer.create(dealerData);
    return res.status(201).json({ message: "Dealer added successfully", dealer: newDealer });
  } catch (error) {
    return sendError(res, error, "Failed to add dealer");
  }
});

// Fetch dealers
router.get("/", async (req, res) => {
  try {
    const { limit, skip } = parsePagination(req.query);
    const dealers = await Dealer.find().sort({ createdAt: -1 }).skip(skip).limit(limit);
    return res.status(200).json(dealers);
  } catch (error) {
    return sendError(res, error, "Failed to fetch dealers");
  }
});

module.exports = router;
