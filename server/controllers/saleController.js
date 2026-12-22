const mongoose = require("mongoose");
const crypto = require("crypto");

const Sale = require("../models/Sale");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");

const {
  createNotificationsForAllUsers,
} = require("../services/notificationService");
const createSale = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      customerName,
      customerPhone,
      items,
      paymentMethod,
      paymentStatus,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add at least one product to the sale.",
      });
    }

    const allowedPaymentMethods = [
      "cash",
      "bank_transfer",
      "mobile_money",
    ];

    const allowedPaymentStatuses = ["paid", "pending"];

    if (
      paymentMethod &&
      !allowedPaymentMethods.includes(paymentMethod)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method.",
      });
    }

    if (
      paymentStatus &&
      !allowedPaymentStatuses.includes(paymentStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status.",
      });
    }

    // Combine duplicate product IDs so stock cannot be oversold.
    const quantities = new Map();

    for (const item of items) {
      if (
        !item.productId ||
        !mongoose.isValidObjectId(item.productId)
      ) {
        return res.status(400).json({
          success: false,
          message: "A valid product ID is required for every item.",
        });
      }

      if (
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Product quantities must be positive whole numbers.",
        });
      }

      const productId = item.productId.toString();

      quantities.set(
        productId,
        (quantities.get(productId) || 0) + item.quantity
      );
    }

    const invoiceNumber = `SW-${Date.now()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    let createdSale;

   await session.withTransaction(async () => {
  const saleItems = [];
  const movements = [];
  const stockAlerts = [];
  let totalAmount = 0;

      const sortedItems = [...quantities.entries()].sort((a, b) =>
        a[0].localeCompare(b[0])
      );

      for (const [productId, quantity] of sortedItems) {
        const product = await Product.findOne({
          _id: productId,
          isActive: true,
        }).session(session);

        if (!product) {
          const error = new Error(
            `Product ${productId} was not found or is inactive.`
          );
          error.statusCode = 404;
          throw error;
        }

        if (product.quantity < quantity) {
          const error = new Error(
            `Insufficient stock for ${product.name}. Available: ${product.quantity}, requested: ${quantity}.`
          );
          error.statusCode = 409;
          throw error;
        }

        const previousQuantity = product.quantity;
        const newQuantity = previousQuantity - quantity;
        const threshold = Number(product.lowStockThreshold ?? 0);

if (newQuantity === 0 && previousQuantity > 0) {
  stockAlerts.push({
    type: "out_of_stock",
    title: "Product Out of Stock",
    message: `${product.name} is now out of stock.`,
    relatedProduct: product._id,
  });
} else if (
  previousQuantity > threshold &&
  newQuantity <= threshold &&
  newQuantity > 0
) {
  stockAlerts.push({
    type: "low_stock",
    title: "Low Stock Alert",
    message: `${product.name} has only ${newQuantity} units remaining.`,
    relatedProduct: product._id,
  });
}

        // Conditional update prevents selling unavailable stock.
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: productId,
            isActive: true,
            quantity: { $gte: quantity },
          },
          {
            $inc: { quantity: -quantity },
          },
          {
            new: true,
            runValidators: true,
            session,
          }
        );

        if (!updatedProduct) {
          const error = new Error(
            `Stock changed while processing ${product.name}. Please try again.`
          );
          error.statusCode = 409;
          throw error;
        }

        const subtotal = quantity * product.sellingPrice;

        saleItems.push({
          product: product._id,
          productName: product.name,
          sku: product.sku,
          quantity,
          unitPrice: product.sellingPrice,
          subtotal,
        });

        totalAmount += subtotal;

        movements.push({
          product: product._id,
          type: "stock_out",
          quantity,
          previousQuantity,
          newQuantity,
          note: `Sale invoice ${invoiceNumber}`,
          performedBy: req.user._id,
        });
      }

      const [sale] = await Sale.create(
        [
          {
            invoiceNumber,
            customerName:
              customerName?.trim() || "Walk-in Customer",
            customerPhone: customerPhone?.trim() || "",
            items: saleItems,
            totalAmount,
            paymentMethod: paymentMethod || "cash",
            paymentStatus: paymentStatus || "paid",
            createdBy: req.user._id,
          },
        ],
        { session }
      );

      // Link stock movement records to the sale.
const linkedMovements = movements.map((movement) => ({
  ...movement,
  sale: sale._id,
}));

await StockMovement.create(linkedMovements, { session });

// Create a persistent notification for every user.
await createNotificationsForAllUsers({
  type: "sale",
  title: "New Sale Recorded",
  message: `${sale.customerName} · ETB ${totalAmount.toLocaleString("en-US")}`,
  relatedSale: sale._id,
  session,
});

// Create stock alerts when products cross their stock thresholds.
for (const alert of stockAlerts) {
  await createNotificationsForAllUsers({
    ...alert,
    relatedSale: sale._id,
    session,
  });
}

createdSale = sale;
    }); // Close the MongoDB transaction

    return res.status(201).json({
      success: true,
      message: "Sale created successfully. Inventory updated.",
      sale: createdSale,
    });
  } catch (error) {
    console.error("Create Sale Error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.code === 11000
          ? "Invoice number conflict. Please try again."
          : error.message || "Failed to create sale.",
    });
  } finally {
    await session.endSession();
  }
};

const getSales = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.search) {
      const search = req.query.search.trim();

      filter.$or = [
        { invoiceNumber: { $regex: search, $options: "i" } },
        { customerName: { $regex: search, $options: "i" } },
        { customerPhone: { $regex: search, $options: "i" } },
      ];
    }

    const [sales, total] = await Promise.all([
      Sale.find(filter)
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Sale.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: sales.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      sales,
    });
  } catch (error) {
    console.error("Get Sales Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve sales.",
    });
  }
};

const getSaleById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sale ID.",
      });
    }

    const sale = await Sale.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("items.product", "name sku");

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found.",
      });
    }

    return res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    console.error("Get Sale Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve sale.",
    });
  }
};

const getSalesAnalytics = async (req, res) => {
  try {
    const sevenDaysAgo = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000
    );

    const [summaryResult, dailySales] = await Promise.all([
      Sale.aggregate([
        {
          $group: {
            _id: null,

            totalSales: { $sum: 1 },

            totalRevenue: {
              $sum: "$totalAmount",
            },

            paidRevenue: {
              $sum: {
                $cond: [
                  { $eq: ["$paymentStatus", "paid"] },
                  "$totalAmount",
                  0,
                ],
              },
            },

            pendingAmount: {
              $sum: {
                $cond: [
                  { $eq: ["$paymentStatus", "pending"] },
                  "$totalAmount",
                  0,
                ],
              },
            },

            paidSales: {
              $sum: {
                $cond: [
                  { $eq: ["$paymentStatus", "paid"] },
                  1,
                  0,
                ],
              },
            },

            pendingSales: {
              $sum: {
                $cond: [
                  { $eq: ["$paymentStatus", "pending"] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),

      Sale.aggregate([
        {
          $match: {
            createdAt: { $gte: sevenDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Africa/Addis_Ababa",
              },
            },

            totalSales: { $sum: 1 },
            revenue: { $sum: "$totalAmount" },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ]),
    ]);

    const summary = summaryResult[0] || {
      totalSales: 0,
      totalRevenue: 0,
      paidRevenue: 0,
      pendingAmount: 0,
      paidSales: 0,
      pendingSales: 0,
    };

    return res.status(200).json({
      success: true,
      summary: {
        ...summary,
        averageSaleValue:
          summary.totalSales > 0
            ? Number(
                (summary.totalRevenue / summary.totalSales).toFixed(2)
              )
            : 0,
      },
      dailySales,
    });
  } catch (error) {
    console.error("Sales Analytics Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve sales analytics.",
    });
  }
};

module.exports = {
  createSale,
  getSales,
  getSaleById,
  getSalesAnalytics,
};