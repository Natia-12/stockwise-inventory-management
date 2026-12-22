import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Archive,
  Package,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";

const initialForm = {
  name: "",
  sku: "",
  description: "",
  category: "",
  purchasePrice: "",
  sellingPrice: "",
  quantity: 0,
  lowStockThreshold: 5,
  unit: "piece",
};

function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [refresh, setRefresh] = useState(0);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/products", {
        params: {
          search,
          category,
          page,
          limit: 10,
        },
      });

      const data = response.data;

      setProducts(data.products || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load products. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [search, category, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 350);

    return () => clearTimeout(timer);
  }, [fetchProducts, refresh]);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);

    setForm({
      name: product.name || "",
      sku: product.sku || "",
      description: product.description || "",
      category: product.category || "",
      purchasePrice: product.purchasePrice ?? "",
      sellingPrice: product.sellingPrice ?? "",
      quantity: product.quantity ?? 0,
      lowStockThreshold: product.lowStockThreshold ?? 5,
      unit: product.unit || "piece",
    });

    setError("");
    setModalOpen(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        purchasePrice: Number(form.purchasePrice),
        sellingPrice: Number(form.sellingPrice),
        quantity: Number(form.quantity),
        lowStockThreshold: Number(form.lowStockThreshold),
      };

      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, payload);
        setSuccess("Product updated successfully.");
      } else {
        await api.post("/products", payload);
        setSuccess("Product added successfully.");
      }

      setModalOpen(false);
      setForm(initialForm);
      setEditingProduct(null);
      setPage(1);
      setRefresh((previous) => previous + 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save product. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/products/${product._id}`);

      setSuccess("Product archived successfully.");

      if (products.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        setRefresh((previous) => previous + 1);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to archive product."
      );
    }
  };

  const formatPrice = (amount) =>
    `ETB ${Number(amount || 0).toLocaleString("en-US")}`;

  const getStockStatus = (product) => {
    if (product.quantity === 0) {
      return { label: "Out of stock", className: "out" };
    }

    if (product.quantity <= product.lowStockThreshold) {
      return { label: "Low stock", className: "low" };
    }

    return { label: "In stock", className: "available" };
  };

  const categories = [
    ...new Set(products.map((product) => product.category)),
  ].sort();

  return (
    <section className="products-page">
      <div className="products-heading">
        <div>
          <h2>Products Management</h2>
          <p>Manage your products, prices, and stock levels.</p>
        </div>

        <button className="primary-button" onClick={openAddModal}>
          <Plus size={18} />
          Add Product
        </button>
      </div>

      <div className="products-summary">
        <div className="products-summary-icon">
          <Package size={23} />
        </div>

        <div>
          <span>Total active products</span>
          <strong>{total}</strong>
        </div>
      </div>

      {success && (
        <div className="products-success">
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="products-error">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="products-toolbar">
        <div className="products-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
          className="products-filter"
        >
          <option value="">All categories</option>

          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <button
          className="refresh-button"
          onClick={() => setRefresh((previous) => previous + 1)}
          title="Refresh products"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="products-table-card">
        <div className="products-table-heading">
          <div>
            <h3>Product Inventory</h3>
            <p>Products registered in your inventory system.</p>
          </div>

          <span>{total} products</span>
        </div>

        <div className="table-wrapper">
          <table className="products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Purchase Price</th>
                <th>Selling Price</th>
                <th>Quantity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="products-empty">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="8" className="products-empty">
                    No products found. Add your first product.
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const status = getStockStatus(product);

                  return (
                    <tr key={product._id}>
                      <td>
                        <div className="product-name-cell">
                          <div className="product-table-icon">
                            <Package size={19} />
                          </div>

                          <div>
                            <strong>{product.name}</strong>
                            <span>{product.unit}</span>
                          </div>
                        </div>
                      </td>

                      <td className="sku-cell">{product.sku}</td>

                      <td>{product.category}</td>

                      <td>{formatPrice(product.purchasePrice)}</td>

                      <td className="selling-price">
                        {formatPrice(product.sellingPrice)}
                      </td>

                      <td>
                        <strong>{product.quantity}</strong>
                      </td>

                      <td>
                        <span
                          className={`product-stock-badge ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </td>

                      <td>
                        <div className="product-actions">
                          <button
                            onClick={() => openEditModal(product)}
                            title="Edit product"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => handleArchive(product)}
                            title="Archive product"
                            className="archive-action"
                          >
                            <Archive size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="products-pagination">
          <span>
            Page {page} of {pages}
          </span>

          <div>
            <button
              disabled={page <= 1}
              onClick={() => setPage((previous) => previous - 1)}
            >
              <ChevronLeft size={18} />
              Previous
            </button>

            <button
              disabled={page >= pages}
              onClick={() => setPage((previous) => previous + 1)}
            >
              Next
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div
          className="product-modal-overlay"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="product-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="product-modal-heading">
              <div>
                <h2>
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>

                <p>
                  Enter the product information below.
                </p>
              </div>

              <button onClick={() => setModalOpen(false)}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="product-form-grid">
                <label>
                  Product Name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Samsung Galaxy A15"
                    maxLength="120"
                    required
                  />
                </label>

                <label>
                  SKU *
                  <input
                    name="sku"
                    value={form.sku}
                    onChange={handleChange}
                    placeholder="e.g. SAM-A15-001"
                    required
                  />
                </label>

                <label>
                  Category *
                  <input
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    placeholder="e.g. Electronics"
                    required
                  />
                </label>

                <label>
                  Unit
                  <select
                    name="unit"
                    value={form.unit}
                    onChange={handleChange}
                  >
                    {[
                      "piece",
                      "kg",
                      "litre",
                      "box",
                      "pack",
                      "dozen",
                      "set",
                      "other",
                    ].map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Purchase Price (ETB) *
                  <input
                    type="number"
                    name="purchasePrice"
                    value={form.purchasePrice}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                  />
                </label>

                <label>
                  Selling Price (ETB) *
                  <input
                    type="number"
                    name="sellingPrice"
                    value={form.sellingPrice}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                  />
                </label>

                {!editingProduct && (
                  <label>
                    Initial Quantity
                    <input
                      type="number"
                      name="quantity"
                      value={form.quantity}
                      onChange={handleChange}
                      min="0"
                      step="1"
                    />
                  </label>
                )}

                <label>
                  Low Stock Alert Threshold
                  <input
                    type="number"
                    name="lowStockThreshold"
                    value={form.lowStockThreshold}
                    onChange={handleChange}
                    min="0"
                    step="1"
                  />
                </label>

                <label className="product-description-field">
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Optional product description..."
                    maxLength="1000"
                    rows="3"
                  />
                </label>
              </div>

              {error && (
                <div className="products-error modal-error">
                  {error}
                </div>
              )}

              <div className="product-modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Products;