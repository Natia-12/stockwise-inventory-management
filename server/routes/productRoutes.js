const express = require("express");

const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// All product routes require authentication.
router.use(protect);

// Read products: admin and staff.
router.get("/", getProducts);
router.get("/:id", getProductById);

// Create and update products: admin and staff.
router.post("/", authorize("admin", "staff"), createProduct);
router.put("/:id", authorize("admin", "staff"), updateProduct);

// Archive products: admin only.
router.delete("/:id", authorize("admin"), deleteProduct);

module.exports = router;
