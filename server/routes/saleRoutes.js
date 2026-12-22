const express = require("express");

const {
  createSale,
  getSales,
  getSaleById,
  getSalesAnalytics,
} = require("../controllers/saleController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All sales routes require authentication.
router.use(protect);

// Sales analytics
router.get("/analytics", getSalesAnalytics);

// Sales history
router.get("/", getSales);

// Individual sale
router.get("/:id", getSaleById);

// Admin and staff can record sales.
router.post("/", authorize("admin", "staff"), createSale);

module.exports = router;