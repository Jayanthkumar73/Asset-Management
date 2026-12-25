const express = require("express");
const Asset = require("../models/Asset.js");
const { sendError } = require("../middleware/security");

const router = express.Router();

const parsePagination = (query) => {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 500) : 100;
  return { limit, skip: (page - 1) * limit };
};

const parseNonNegativeNumber = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
};

const parseValidDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toTrimmedString = (value) => (typeof value === "string" ? value.trim() : "");

router.post("/add", async (req, res) => {
  try {
    const assetType = toTrimmedString(req.body?.assetType);
    const assetName = toTrimmedString(req.body?.assetName);
    const assetModelId = toTrimmedString(req.body?.assetModelId);
    const dealer = toTrimmedString(req.body?.dealer);
    const repairThreshold = parseNonNegativeNumber(req.body?.repairThreshold);
    const quantity = parseNonNegativeNumber(req.body?.quantity);
    const costPerUnit = parseNonNegativeNumber(req.body?.costPerUnit);
    const issueDate = parseValidDate(req.body?.issueDate);
    const warrantyDate = parseValidDate(req.body?.warrantyDate);

    if (!assetType || !assetName || !assetModelId || !dealer) {
      return res.status(400).json({
        error: "assetType, assetName, assetModelId, and dealer are required",
      });
    }

    if (repairThreshold === null || quantity === null || costPerUnit === null) {
      return res.status(400).json({
        error: "repairThreshold, quantity, and costPerUnit must be finite non-negative numbers",
      });
    }

    if (!issueDate || !warrantyDate) {
      return res.status(400).json({
        error: "issueDate and warrantyDate must be valid dates",
      });
    }

    const newAsset = await Asset.create({
      assetType,
      assetName,
      assetModelId,
      repairThreshold,
      dealer,
      quantity,
      issueDate,
      warrantyDate,
      costPerUnit,
    });

    return res.status(201).json({ message: "Asset added successfully", asset: newAsset });
  } catch (error) {
    return sendError(res, error, "Failed to add asset");
  }
});

router.get("/", async (req, res) => {
  try {
    const { limit, skip } = parsePagination(req.query);
    const assets = await Asset.find().sort({ createdAt: -1 }).skip(skip).limit(limit);
    return res.status(200).json(assets);
  } catch (error) {
    return sendError(res, error, "Failed to fetch assets");
  }
});

module.exports = router;
