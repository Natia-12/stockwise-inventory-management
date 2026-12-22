const express = require("express");

const {
  stockIn,
  stockOut,
  adjustStock,
  getStockMovements,
  getLowStockProducts,
} = require("../controllers/inventoryController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

// Inventory operations: admin and staff.
router.post("/stock-in", authorize("admin", "staff"), stockIn);
router.post("/stock-out", authorize("admin", "staff"), stockOut);

// Only admins can make manual stock adjustments.
router.post("/adjust", authorize("admin"), adjustStock);

// Inventory reports.
router.get("/movements", getStockMovements);
router.get("/low-stock", getLowStockProducts);

module.exports = router;