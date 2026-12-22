import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Search,
  Receipt,
  CreditCard,
  Banknote,
  Smartphone,
  X,
  CheckCircle,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";
import api from "../services/api";
import "./Sales.css";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

function Sales() {
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productSearch, setProductSearch] = useState("");

  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentStatus, setPaymentStatus] = useState("paid");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lastSale, setLastSale] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoadingProducts(true);
      setError("");

      const response = await api.get("/products", {
        params: { limit: 100, page: 1 },
      });

      setProducts(response.data.products || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load products."
      );
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const filteredProducts = useMemo(() => {
    const search = productSearch.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !search ||
        product.name?.toLowerCase().includes(search) ||
        product.sku?.toLowerCase().includes(search) ||
        product.category?.toLowerCase().includes(search);

      return matchesSearch && product.quantity > 0 && product.isActive !== false;
    });
  }, [products, productSearch]);

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const totalAmount = cart.reduce(
    (total, item) => total + item.quantity * item.unitPrice,
    0
  );

  const addToCart = (product) => {
    setError("");
    setSuccess("");

    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item.productId === product._id
      );

      if (existing) {
        if (existing.quantity >= product.quantity) {
          setError(`Only ${product.quantity} units of ${product.name} are available.`);
          return currentCart;
        }

        return currentCart.map((item) =>
          item.productId === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...currentCart,
        {
          productId: product._id,
          name: product.name,
          sku: product.sku,
          unitPrice: product.sellingPrice,
          available: product.quantity,
          quantity: 1,
        },
      ];
    });
  };

  const updateQuantity = (productId, amount) => {
    setError("");

    setCart((currentCart) =>
      currentCart.map((item) => {
        if (item.productId !== productId) return item;

        const nextQuantity = item.quantity + amount;

        if (nextQuantity < 1) return item;

        if (nextQuantity > item.available) {
          setError(`Only ${item.available} units of ${item.name} are available.`);
          return item;
        }

        return { ...item, quantity: nextQuantity };
      })
    );
  };

  const removeFromCart = (productId) => {
    setCart((currentCart) =>
      currentCart.filter((item) => item.productId !== productId)
    );
  };

  const resetSale = () => {
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setPaymentMethod("cash");
    setPaymentStatus("paid");
    setError("");
  };

  const submitSale = async (event) => {
    event.preventDefault();

    if (cart.length === 0) {
      setError("Please add at least one product to the sale.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const payload = {
        customerName: customerName.trim() || "Walk-in Customer",
        customerPhone: customerPhone.trim(),
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        paymentMethod,
        paymentStatus,
      };

      const response = await api.post("/sales", payload);

      setLastSale(response.data.sale);
      setSuccess(response.data.message || "Sale completed successfully.");

      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setPaymentMethod("cash");
      setPaymentStatus("paid");

      await fetchProducts();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to complete the sale. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sales-page">
      <div className="sales-header">
        <div>
          <span className="sales-eyebrow">TRANSACTION MANAGEMENT</span>
          <h1>New Sale</h1>
          <p>Create an invoice and update your inventory automatically.</p>
        </div>

        <div className="sales-header-icon">
          <ShoppingCart size={25} />
        </div>
      </div>

      {error && (
        <div className="sales-alert sales-alert-error">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="sales-alert sales-alert-success">
          <CheckCircle size={19} />
          <span>{success}</span>
          {lastSale?.invoiceNumber && (
            <strong>{lastSale.invoiceNumber}</strong>
          )}
          <button onClick={() => setSuccess("")} aria-label="Dismiss success">
            <X size={17} />
          </button>
        </div>
      )}

      {lastSale && (
        <div className="last-sale-card">
          <div className="last-sale-icon">
            <Receipt size={22} />
          </div>
          <div>
            <strong>Last invoice: {lastSale.invoiceNumber}</strong>
            <span>
              {formatCurrency(lastSale.totalAmount)} ·{" "}
              {lastSale.customerName}
            </span>
          </div>
          <CheckCircle size={21} className="last-sale-check" />
        </div>
      )}

      <div className="sales-layout">
        <section className="sales-products-panel">
          <div className="sales-panel-heading">
            <div>
              <h2>Select Products</h2>
              <p>Choose available products to add to this sale.</p>
            </div>
            <span className="product-count">{filteredProducts.length} available</span>
          </div>

          <div className="sales-search">
            <Search size={19} />
            <input
              type="text"
              placeholder="Search by product name, SKU or category..."
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
            />
          </div>

          {loadingProducts ? (
            <div className="sales-loading">
              <LoaderCircle className="sales-spinner" size={28} />
              <span>Loading products...</span>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="sales-empty-products">
              <ShoppingCart size={34} />
              <h3>No available products</h3>
              <p>Products with available stock will appear here.</p>
            </div>
          ) : (
            <div className="sales-product-grid">
              {filteredProducts.map((product) => (
                <article className="sales-product-card" key={product._id}>
                  <div className="sales-product-top">
                    <div className="sales-product-icon">
                      <ShoppingCart size={21} />
                    </div>
                    <span
                      className={
                        product.quantity <= product.lowStockThreshold
                          ? "sales-stock-warning"
                          : "sales-stock-normal"
                      }
                    >
                      {product.quantity} in stock
                    </span>
                  </div>

                  <h3>{product.name}</h3>
                  <span className="sales-product-sku">{product.sku}</span>

                  <div className="sales-product-bottom">
                    <strong>{formatCurrency(product.sellingPrice)}</strong>
                    <button
                      type="button"
                      onClick={() => addToCart(product)}
                      title="Add to cart"
                    >
                      <Plus size={18} />
                      Add
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="sales-cart-panel">
          <div className="sales-cart-heading">
            <div>
              <h2>Sale Details</h2>
              <p>Review items before checkout.</p>
            </div>
            <span className="cart-count">{totalItems}</span>
          </div>

          <form onSubmit={submitSale}>
            <div className="sales-cart-items">
              {cart.length === 0 ? (
                <div className="sales-empty-cart">
                  <ShoppingCart size={35} />
                  <strong>Your cart is empty</strong>
                  <span>Add products to start a sale.</span>
                </div>
              ) : (
                cart.map((item) => (
                  <div className="sales-cart-item" key={item.productId}>
                    <div className="cart-item-info">
                      <strong>{item.name}</strong>
                      <span>{item.sku}</span>
                      <small>{formatCurrency(item.unitPrice)} each</small>
                    </div>

                    <div className="cart-item-controls">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, -1)}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <strong className="cart-item-subtotal">
                      {formatCurrency(item.quantity * item.unitPrice)}
                    </strong>

                    <button
                      type="button"
                      className="cart-remove-button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label="Remove product"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="sales-form-divider" />

            <div className="sales-customer-fields">
              <h3>Customer Information</h3>

              <label>
                Customer name
                <input
                  type="text"
                  placeholder="Walk-in Customer"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  maxLength={100}
                />
              </label>

              <label>
                Phone number
                <input
                  type="tel"
                  placeholder="Customer phone number"
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value)}
                  maxLength={30}
                />
              </label>
            </div>

            <div className="sales-payment-section">
              <h3>Payment Method</h3>

              <div className="payment-method-options">
                <button
                  type="button"
                  className={paymentMethod === "cash" ? "payment-option active" : "payment-option"}
                  onClick={() => setPaymentMethod("cash")}
                >
                  <Banknote size={18} />
                  Cash
                </button>

                <button
                  type="button"
                  className={paymentMethod === "bank_transfer" ? "payment-option active" : "payment-option"}
                  onClick={() => setPaymentMethod("bank_transfer")}
                >
                  <CreditCard size={18} />
                  Bank
                </button>

                <button
                  type="button"
                  className={paymentMethod === "mobile_money" ? "payment-option active" : "payment-option"}
                  onClick={() => setPaymentMethod("mobile_money")}
                >
                  <Smartphone size={18} />
                  Mobile
                </button>
              </div>

              <label className="payment-status-label">
                Payment status
                <select
                  value={paymentStatus}
                  onChange={(event) => setPaymentStatus(event.target.value)}
                >
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                </select>
              </label>
            </div>

            <div className="sales-total-section">
              <div>
                <span>Total items</span>
                <strong>{totalItems}</strong>
              </div>

              <div className="sales-grand-total">
                <span>Total amount</span>
                <strong>{formatCurrency(totalAmount)}</strong>
              </div>
            </div>

            <button
              type="submit"
              className="complete-sale-button"
              disabled={submitting || cart.length === 0 || loadingProducts}
            >
              {submitting ? (
                <>
                  <LoaderCircle className="sales-spinner" size={19} />
                  Processing Sale...
                </>
              ) : (
                <>
                  <CheckCircle size={19} />
                  Complete Sale
                </>
              )}
            </button>

            <button
              type="button"
              className="clear-sale-button"
              onClick={resetSale}
              disabled={submitting || cart.length === 0}
            >
              Clear Sale
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}

export default Sales;