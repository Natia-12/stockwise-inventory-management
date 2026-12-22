const mongoose = require("mongoose");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");
const {
  createNotificationsForAllUsers,
} = require("../services/notificationService");
// COMMON INVENTORY MOVEMENT FUNCTION
// COMMON INVENTORY MOVEMENT FUNCTION
const performMovement = async ({
  productId,
  delta,
  type,
  note,
  userId,
}) => {
  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      const filter = {
        _id: productId,
        isActive: true,
      };

      // Prevent inventory from becoming negative.
      if (delta < 0) {
        filter.quantity = { $gte: Math.abs(delta) };
      }

      const product = await Product.findOneAndUpdate(
        filter,
        { $inc: { quantity: delta } },
        { new: true, runValidators: true, session }
      );

      if (!product) {
        const error = new Error(
          "Product not found or insufficient stock."
        );

        error.statusCode = 409;
        throw error;
      }

      const previousQuantity = product.quantity - delta;
      const newQuantity = product.quantity;
      const threshold = Number(product.lowStockThreshold ?? 0);

      // Record stock movement.
      const [movement] = await StockMovement.create(
        [
          {
            product: product._id,
            type,
            quantity: Math.abs(delta),
            previousQuantity,
            newQuantity,
            note,
            performedBy: userId,
          },
        ],
        { session }
      );

      // Generate notification when stock reaches zero.
      if (previousQuantity > 0 && newQuantity === 0) {
        await createNotificationsForAllUsers({
          type: "out_of_stock",
          title: "Product Out of Stock",
          message: `${product.name} is now out of stock.`,
          relatedProduct: product._id,
          session,
        });
      }

      // Generate notification when stock crosses into low-stock territory.
      else if (
        previousQuantity > threshold &&
        newQuantity > 0 &&
        newQuantity <= threshold
      ) {
        await createNotificationsForAllUsers({
          type: "low_stock",
          title: "Low Stock Alert",
          message: `${product.name} has only ${newQuantity} units remaining.`,
          relatedProduct: product._id,
          session,
        });
      }

      // Notify users when stock recovers above its threshold.
      else if (
        previousQuantity <= threshold &&
        newQuantity > threshold
      ) {
        await createNotificationsForAllUsers({
          type: "stock_restored",
          title: "Stock Restored",
          message: `${product.name} stock has recovered to ${newQuantity} units.`,
          relatedProduct: product._id,
          session,
        });
      }

      result = { product, movement };
    });

    return result;
  } finally {
    await session.endSession();
  }
};


// STOCK IN
const stockIn = async (req, res) => {
  try {
    const { productId, quantity, note } = req.body;

    if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid product ID and positive whole-number quantity.",
      });
    }

    const result = await performMovement({
      productId,
      delta: quantity,
      type: "stock_in",
      note,
      userId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: "Stock added successfully.",
      product: result.product,
      movement: result.movement,
    });
  } catch (error) {
    res.status(error.statusCode || 400).json({
      success: false,
      message: error.message,
    });
  }
};

// STOCK OUT
const stockOut = async (req, res) => {
  try {
    const { productId, quantity, note } = req.body;

    if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid product ID and positive whole-number quantity.",
      });
    }

    const result = await performMovement({
      productId,
      delta: -quantity,
      type: "stock_out",
      note,
      userId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: "Stock removed successfully.",
      product: result.product,
      movement: result.movement,
    });
  } catch (error) {
    res.status(error.statusCode || 400).json({
      success: false,
      message: error.message,
    });
  }
};

// STOCK ADJUSTMENT
const adjustStock = async (req, res) => {
  try {
    const { productId, quantityDelta, note } = req.body;

    if (
      !productId ||
      !Number.isInteger(quantityDelta) ||
      quantityDelta === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid product ID and non-zero whole-number quantityDelta.",
      });
    }

    const result = await performMovement({
      productId,
      delta: quantityDelta,
      type: "adjustment",
      note,
      userId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: "Stock adjusted successfully.",
      product: result.product,
      movement: result.movement,
    });
  } catch (error) {
    res.status(error.statusCode || 400).json({
      success: false,
      message: error.message,
    });
  }
};

// GET STOCK MOVEMENT HISTORY
const getStockMovements = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = {};

    if (req.query.productId) {
      if (!mongoose.isValidObjectId(req.query.productId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID.",
        });
      }

      filter.product = req.query.productId;
    }

    if (req.query.type) {
      if (!["stock_in", "stock_out", "adjustment"].includes(req.query.type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid movement type.",
        });
      }

      filter.type = req.query.type;
    }

    const total = await StockMovement.countDocuments(filter);

    const movements = await StockMovement.find(filter)
      .populate("product", "name sku")
      .populate("performedBy", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      movements,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve stock movements.",
    });
  }
};

// GET LOW STOCK PRODUCTS
const getLowStockProducts = async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true,
      $expr: {
        $lte: ["$quantity", "$lowStockThreshold"],
      },
    }).sort({ quantity: 1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve low-stock products.",
    });
  }
};

module.exports = {
  stockIn,
  stockOut,
  adjustStock,
  getStockMovements,
  getLowStockProducts,
};