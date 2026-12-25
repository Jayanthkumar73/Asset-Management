const express = require("express");
const Asset = require("../models/Asset");
const Warehouse = require("../models/warehouse");
const AssetService = require("../models/Asset-service");
const Dealer = require("../models/Dealers");
const { sendError } = require("../middleware/security");

const router = express.Router();

// GET /overview
router.get("/overview", async (req, res) => {
  try {
    const [totalAssets, availableAssets, repairAssets, totalDealers] = await Promise.all([
      Asset.countDocuments(),
      Warehouse.countDocuments(),
      AssetService.countDocuments(),
      Dealer.countDocuments(),
    ]);

    return res.json({
      totalAssets,
      overallAssets: totalAssets,
      availableAssets,
      repairAssets,
      usersLoggedIn: 1,
      dealers: totalDealers,
    });
  } catch (error) {
    return sendError(res, error, "Error fetching overview");
  }
});

// GET /recentActivity
router.get("/recentActivity", async (req, res) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 50) : 50;

    const assets = await Asset.find().sort({ createdAt: -1 }).limit(limit).lean();
    const defaultOrg = process.env.ORG_NAME || "Asset Management";

    const activity = assets.map((asset) => {
      const quantity = asset.quantity ?? 0;
      const rate = asset.costPerUnit ?? 0;
      return {
        id: asset._id,
        company: asset.company || defaultOrg,
        product: asset.assetName || "N/A",
        quantity,
        brand: asset.assetModelId || "N/A",
        rate,
        total: quantity * rate,
      };
    });

    return res.json(activity);
  } catch (error) {
    return sendError(res, error, "Error fetching recent activity");
  }
});

module.exports = router;
