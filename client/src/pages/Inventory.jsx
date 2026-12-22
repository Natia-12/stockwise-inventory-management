import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
  Search,
  Package,
  History,
  X,
  CheckCircle,
  SlidersHorizontal,
} from "lucide-react";
import api from "../services/api";
import "./Inventory.css";

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString();
};

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || fallback;

function Inventory() {
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [lowStock, setLowStock] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("stock");

  const [movementPage, setMovementPage] = useState(1);
  const [movementPages, setMovementPages] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [movementType, setMovementType] = useState("stock-in");

  const [form, setForm] = useState({
    productId: "",
    quantity: "",
    reason: "",
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);

  const fetchInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [productResponse, lowStockResponse] = await Promise.all([
        api.get("/products", {
          params: { limit: 100, page: 1 },
        }),
        api.get("/inventory/low-stock"),
      ]);

      setProducts(productResponse.data.products || []);

      const lowStockData =
        lowStockResponse.data.products ||
        lowStockResponse.data.lowStockProducts ||
        [];

      setLowStock(lowStockData);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load inventory information.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMovements = useCallback(async () => {
    try {
      const response = await api.get("/inventory/movements", {
        params: {
          page: movementPage,
          limit: 10,
        },
      });

      const data = response.data;

      setMovements(
        data.movements ||
          data.stockMovements ||
          data.data?.movements ||
          []
      );

      setMovementPages(data.pages || data.totalPages || 1);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load stock movement history.")
      );
    }
  }, [movementPage]);

  useEffect(() => {
  const timer = setTimeout(() => {
    fetchInventory();
  }, 0);

  return () => clearTimeout(timer);
}, [fetchInventory]);

useEffect(() => {
  const timer = setTimeout(() => {
    fetchMovements();
  }, 0);

  return () => clearTimeout(timer);
}, [fetchMovements]);

  const totalProducts = products.length;

  const totalUnits = products.reduce(
    (total, product) => total + Number(product.quantity || 0),
    0
  );

  const outOfStock = products.filter(
    (product) => Number(product.quantity || 0) === 0
  ).length;

  const openMovementModal = (type) => {
    setMovementType(type);

    setForm({
      productId: "",
      quantity: "",
      reason: "",
      notes: "",
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (submitting) return;

    setShowModal(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.productId) {
      setError("Please select a product.");
      return;
    }

    if (!form.quantity || Number(form.quantity) <= 0) {
      setError("Please enter a valid quantity.");
      return;
    }

    if (movementType === "adjustment" && !form.reason.trim()) {
      setError("Please provide a reason for the adjustment.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const payload = {
        productId: form.productId,
        quantity: Number(form.quantity),
        reason: form.reason,
        notes: form.notes,
      };

      const endpoints = {
        "stock-in": "/inventory/stock-in",
        "stock-out": "/inventory/stock-out",
        adjustment: "/inventory/adjust",
      };

      await api.post(endpoints[movementType], payload);

      setSuccess("Inventory movement completed successfully!");
      setShowModal(false);

      await Promise.all([fetchInventory(), fetchMovements()]);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to complete inventory movement.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter((product) => {
    const query = search.toLowerCase();

    return (
      product.name?.toLowerCase().includes(query) ||
      product.sku?.toLowerCase().includes(query) ||
      product.category?.toLowerCase().includes(query)
    );
  });

  const getStockStatus = (product) => {
    const quantity = Number(product.quantity || 0);
    const threshold = Number(product.lowStockThreshold || 5);

    if (quantity === 0) {
      return { label: "Out of Stock", className: "out" };
    }

    if (quantity <= threshold) {
      return { label: "Low Stock", className: "low" };
    }

    return { label: "In Stock", className: "available" };
  };

  const getMovementType = (movement) => {
    return (
      movement.type ||
      movement.movementType ||
      movement.action ||
      "adjustment"
    );
  };

  return (
    <div className="inventory-page">
      <div className="inventory-heading">
        <div>
          <span className="inventory-eyebrow">INVENTORY MANAGEMENT</span>
          <h1>Inventory Overview</h1>
          <p>Monitor stock levels and manage your product movements.</p>
        </div>

        <button
          className="inventory-refresh"
          onClick={() => {
            fetchInventory();
            fetchMovements();
          }}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="inventory-alert error">
          <AlertTriangle size={18} />
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="inventory-alert success">
          <CheckCircle size={18} />
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="inventory-stats">
        <div className="inventory-stat-card">
          <div className="inventory-stat-icon blue">
            <Package size={23} />
          </div>
          <div>
            <span>Total Products</span>
            <h2>{loading ? "..." : totalProducts}</h2>
            <small>Products in inventory</small>
          </div>
        </div>

        <div className="inventory-stat-card">
          <div className="inventory-stat-icon purple">
            <SlidersHorizontal size={23} />
          </div>
          <div>
            <span>Total Stock Units</span>
            <h2>{loading ? "..." : totalUnits.toLocaleString()}</h2>
            <small>Available inventory quantity</small>
          </div>
        </div>

        <div className="inventory-stat-card">
          <div className="inventory-stat-icon orange">
            <AlertTriangle size={23} />
          </div>
          <div>
            <span>Low Stock Items</span>
            <h2>{loading ? "..." : lowStock.length}</h2>
            <small>Products requiring attention</small>
          </div>
        </div>

        <div className="inventory-stat-card">
          <div className="inventory-stat-icon red">
            <Package size={23} />
          </div>
          <div>
            <span>Out of Stock</span>
            <h2>{loading ? "..." : outOfStock}</h2>
            <small>Products with zero quantity</small>
          </div>
        </div>
      </div>

      <div className="inventory-actions">
        <button
          className="inventory-action-btn stock-in-btn"
          onClick={() => openMovementModal("stock-in")}
        >
          <ArrowDownToLine size={18} />
          Stock In
        </button>

        <button
          className="inventory-action-btn stock-out-btn"
          onClick={() => openMovementModal("stock-out")}
        >
          <ArrowUpFromLine size={18} />
          Stock Out
        </button>

        <button
          className="inventory-action-btn adjustment-btn"
          onClick={() => openMovementModal("adjustment")}
        >
          <SlidersHorizontal size={18} />
          Adjust Stock
        </button>
      </div>

      <div className="inventory-content-card">
        <div className="inventory-tabs">
          <button
            className={activeTab === "stock" ? "active" : ""}
            onClick={() => setActiveTab("stock")}
          >
            <Package size={17} />
            Stock Levels
          </button>

          <button
            className={activeTab === "movements" ? "active" : ""}
            onClick={() => setActiveTab("movements")}
          >
            <History size={17} />
            Movement History
          </button>

          <button
            className={activeTab === "alerts" ? "active" : ""}
            onClick={() => setActiveTab("alerts")}
          >
            <AlertTriangle size={17} />
            Low Stock Alerts
            {lowStock.length > 0 && (
              <span className="inventory-tab-count">
                {lowStock.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === "stock" && (
          <>
            <div className="inventory-table-heading">
              <div>
                <h3>Current Stock Levels</h3>
                <p>View and monitor your product quantities.</p>
              </div>

              <div className="inventory-search">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>

            <div className="inventory-table-wrapper">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Threshold</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="inventory-empty">
                        Loading inventory...
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="inventory-empty">
                        No products found.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product) => {
                      const status = getStockStatus(product);

                      return (
                        <tr key={product._id}>
                          <td>
                            <strong>{product.name}</strong>
                          </td>

                          <td>{product.sku}</td>

                          <td>{product.category}</td>

                          <td>
                            <strong>
                              {product.quantity} {product.unit}
                            </strong>
                          </td>

                          <td>{product.lowStockThreshold ?? 5}</td>

                          <td>
                            <span
                              className={`inventory-status ${status.className}`}
                            >
                              {status.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === "movements" && (
          <>
            <div className="inventory-table-heading">
              <div>
                <h3>Stock Movement History</h3>
                <p>Track inventory changes and transactions.</p>
              </div>
            </div>

            <div className="inventory-table-wrapper">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Movement</th>
                    <th>Quantity</th>
                    <th>Previous Stock</th>
                    <th>New Stock</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {movements.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="inventory-empty">
                        No stock movements found.
                      </td>
                    </tr>
                  ) : (
                    movements.map((movement) => (
                      <tr key={movement._id}>
                        <td>
                          <strong>
                            {movement.product?.name ||
                              movement.productName ||
                              "Product"}
                          </strong>
                        </td>

                        <td>
                          <span
                            className={`inventory-status ${getMovementType(
                              movement
                            )
                              .toLowerCase()
                              .replace(/\s+/g, "-")}`}
                          >
                            {getMovementType(movement)}
                          </span>
                        </td>

                        <td>{movement.quantity}</td>

                        <td>
                          {movement.previousQuantity ??
                            movement.previousStock ??
                            "—"}
                        </td>

                        <td>
                          {movement.newQuantity ??
                            movement.newStock ??
                            "—"}
                        </td>

                        <td>{formatDate(movement.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="inventory-pagination">
              <button
                disabled={movementPage <= 1}
                onClick={() =>
                  setMovementPage((page) => page - 1)
                }
              >
                Previous
              </button>

              <span>
                Page {movementPage} of {movementPages}
              </span>

              <button
                disabled={movementPage >= movementPages}
                onClick={() =>
                  setMovementPage((page) => page + 1)
                }
              >
                Next
              </button>
            </div>
          </>
        )}

        {activeTab === "alerts" && (
          <>
            <div className="inventory-table-heading">
              <div>
                <h3>Low Stock Alerts</h3>
                <p>Products that need replenishment.</p>
              </div>
            </div>

            <div className="inventory-table-wrapper">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Current Quantity</th>
                    <th>Minimum Threshold</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {lowStock.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="inventory-empty">
                        <CheckCircle size={20} />
                        All products have sufficient stock.
                      </td>
                    </tr>
                  ) : (
                    lowStock.map((product) => (
                      <tr key={product._id}>
                        <td>
                          <strong>{product.name}</strong>
                        </td>

                        <td>{product.sku}</td>

                        <td>{product.quantity}</td>

                        <td>
                          {product.lowStockThreshold ?? 5}
                        </td>

                        <td>
                          <span
                            className={`inventory-status ${
                              Number(product.quantity) === 0
                                ? "out"
                                : "low"
                            }`}
                          >
                            {Number(product.quantity) === 0
                              ? "Out of Stock"
                              : "Low Stock"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {showModal && (
        <div
          className="inventory-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="inventory-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="inventory-modal-heading">
              <div>
                <h2>
                  {movementType === "stock-in"
                    ? "Stock In"
                    : movementType === "stock-out"
                    ? "Stock Out"
                    : "Adjust Stock"}
                </h2>

                <p>Enter the inventory movement details.</p>
              </div>

              <button onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Select Product

                <select
                  value={form.productId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      productId: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Choose a product</option>

                  {products.map((product) => (
                    <option
                      key={product._id}
                      value={product._id}
                    >
                      {product.name} — {product.sku} (
                      {product.quantity} available)
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Quantity

                <input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Enter quantity"
                  value={form.quantity}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      quantity: event.target.value,
                    })
                  }
                  required
                />
              </label>

              {movementType === "adjustment" && (
                <label>
                  Adjustment Reason

                  <input
                    type="text"
                    placeholder="Why are you adjusting stock?"
                    value={form.reason}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        reason: event.target.value,
                      })
                    }
                    required
                  />
                </label>
              )}

              <label>
                Notes (Optional)

                <textarea
                  rows="3"
                  placeholder="Additional information..."
                  value={form.notes}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      notes: event.target.value,
                    })
                  }
                />
              </label>

              <div className="inventory-modal-actions">
                <button
                  type="button"
                  className="inventory-cancel"
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inventory-submit"
                  disabled={submitting}
                >
                  {submitting
                    ? "Processing..."
                    : "Confirm Movement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventory;