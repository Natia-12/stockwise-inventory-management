import { useCallback, useEffect, useState } from "react";
import api from "./services/api";
import Login from "./pages/Login";
import Products from "./pages/Products";
import Inventory from "./pages/Inventory";
import Sales from "./pages/Sales";
import { useAuth } from "./context/AuthContext";
import SalesHistory from "./pages/SalesHistory";
import Analytics from "./pages/Analytics";
import Settings from "./pages/settings";

import {
  Package,
  ShoppingCart,
  DollarSign,
  AlertTriangle,
  ArrowUpRight,
  Plus,
  Eye,
  RefreshCw,
} from "lucide-react";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import StatCard from "./components/StatCard";

import "./App.css";

function Dashboard({ setActivePage }) {
  const [products, setProducts] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [summary, setSummary] = useState({});
  const [productTotal, setProductTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [
        productResponse,
        salesResponse,
        analyticsResponse,
        lowStockResponse,
      ] = await Promise.all([
        api.get("/products?limit=100&page=1"),
        api.get("/sales?limit=5&page=1"),
        api.get("/sales/analytics"),
        api.get("/inventory/low-stock"),
      ]);

      setProducts(productResponse.data.products || []);
      setProductTotal(productResponse.data.total || 0);

      setRecentSales(salesResponse.data.sales || []);

      setSummary(analyticsResponse.data.summary || {});

      setLowStockProducts(lowStockResponse.data.products || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard information. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

 useEffect(() => {
  const timer = setTimeout(() => {
    fetchDashboard();
  }, 0);

  return () => clearTimeout(timer);
}, [fetchDashboard]);

  const formatCurrency = (amount = 0) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "ETB",
      minimumFractionDigits: 2,
    }).format(Number(amount) || 0);

  const totalUnits = products.reduce(
    (total, product) => total + (Number(product.quantity) || 0),
    0,
  );

  const outOfStockCount = products.filter(
    (product) => Number(product.quantity) === 0,
  ).length;

  const lowStockCount = lowStockProducts.length;

  const inStockCount = Math.max(0, products.length - lowStockCount);

  const percentage = (value) =>
    products.length ? Math.round((value / products.length) * 100) : 0;

  if (loading) {
    return (
      <div className="analytics-loading">
        <Package size={28} />
        <p>Loading your business dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <AlertTriangle size={30} />
        <h3>Dashboard loading failed</h3>
        <p>{error}</p>
        <button onClick={fetchDashboard}>
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      <section className="welcome-section">
        <div>
          <h2>Welcome back, Admin 👋</h2>
          <p>Here's what's happening with your store today.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setActivePage("Products")}
        >
          <Plus size={18} />
          Add Product
        </button>
      </section>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          className="text-button"
          onClick={fetchDashboard}
          style={{ display: "flex", alignItems: "center", gap: "7px" }}
        >
          <RefreshCw size={15} />
          Refresh dashboard
        </button>
      </div>

      <section className="stats-grid">
        <StatCard
          title="Total Products"
          value={productTotal}
          icon={Package}
          color="blue"
          note="Active products"
        />

        <StatCard
          title="Total Revenue"
          value={formatCurrency(summary.totalRevenue)}
          icon={DollarSign}
          color="green"
          note="All recorded sales"
        />

        <StatCard
          title="Total Sales"
          value={summary.totalSales || 0}
          icon={ShoppingCart}
          color="purple"
          note="Recorded transactions"
        />

        <StatCard
          title="Low Stock Items"
          value={lowStockCount}
          icon={AlertTriangle}
          color="orange"
          note="Needs attention"
        />
      </section>

      <section className="dashboard-main-grid">
        <div className="quick-summary-card">
          <div className="section-heading">
            <div>
              <h3>Inventory Summary</h3>
              <p>Current product stock overview</p>
            </div>

            <Package size={21} />
          </div>

          <div className="inventory-summary">
            <div className="summary-number">
              <span>Total inventory units</span>
              <strong>{totalUnits.toLocaleString()}</strong>
            </div>

            <div className="summary-progress">
              <div className="progress-label">
                <span>In stock products</span>
                <strong>{percentage(inStockCount)}%</strong>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill in-stock"
                  style={{ width: `${percentage(inStockCount)}%` }}
                />
              </div>
            </div>

            <div className="summary-progress">
              <div className="progress-label">
                <span>Low stock products</span>
                <strong>{percentage(lowStockCount)}%</strong>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill low-stock"
                  style={{ width: `${percentage(lowStockCount)}%` }}
                />
              </div>
            </div>

            <div className="summary-progress">
              <div className="progress-label">
                <span>Out of stock products</span>
                <strong>{percentage(outOfStockCount)}%</strong>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill out-stock"
                  style={{ width: `${percentage(outOfStockCount)}%` }}
                />
              </div>
            </div>
          </div>

          <button
            className="text-button"
            onClick={() => setActivePage("Inventory")}
          >
            View inventory <ArrowUpRight size={16} />
          </button>
        </div>

        <div className="quick-summary-card">
          <div className="section-heading">
            <div>
              <h3>Financial Summary</h3>
              <p>Current sales performance</p>
            </div>

            <DollarSign size={21} />
          </div>

          <div className="inventory-summary">
            <div className="summary-number">
              <span>Total revenue</span>
              <strong>{formatCurrency(summary.totalRevenue)}</strong>
            </div>

            <div className="summary-progress">
              <div className="progress-label">
                <span>Paid revenue</span>
                <strong>{formatCurrency(summary.paidRevenue)}</strong>
              </div>
            </div>

            <div className="summary-progress">
              <div className="progress-label">
                <span>Pending payments</span>
                <strong>{formatCurrency(summary.pendingAmount)}</strong>
              </div>
            </div>

            <div className="summary-progress">
              <div className="progress-label">
                <span>Average sale value</span>
                <strong>{formatCurrency(summary.averageSaleValue)}</strong>
              </div>
            </div>
          </div>

          <button
            className="text-button"
            onClick={() => setActivePage("Analytics")}
          >
            View analytics <ArrowUpRight size={16} />
          </button>
        </div>
      </section>

      <section className="dashboard-bottom-grid">
        <div className="content-card recent-sales-card">
          <div className="section-heading">
            <div>
              <h3>Recent Sales</h3>
              <p>Latest transactions from your store</p>
            </div>

            <button
              className="text-button"
              onClick={() => setActivePage("Sales History")}
            >
              View all <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentSales.length > 0 ? (
                  recentSales.map((sale) => {
                    const status =
                      sale.paymentStatus === "paid" ? "Completed" : "Pending";

                    return (
                      <tr key={sale._id}>
                        <td className="invoice-number">{sale.invoiceNumber}</td>
                        <td>{sale.customerName}</td>
                        <td>
                          {sale.items?.[0]?.productName || "Multiple products"}
                        </td>
                        <td className="amount-cell">
                          {formatCurrency(sale.totalAmount)}
                        </td>
                        <td>
                          <span
                            className={`status-badge ${
                              status === "Completed" ? "completed" : "pending"
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center" }}>
                      No sales transactions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="content-card low-stock-card">
          <div className="section-heading">
            <div>
              <h3>Low Stock Alerts</h3>
              <p>Products that need attention</p>
            </div>

            <span className="alert-count">{lowStockCount}</span>
          </div>

          <div className="low-stock-list">
            {lowStockProducts.length > 0 ? (
              lowStockProducts.slice(0, 5).map((product) => (
                <div className="low-stock-item" key={product._id}>
                  <div className="product-icon">
                    <Package size={20} />
                  </div>

                  <div className="low-stock-info">
                    <strong>{product.name}</strong>
                    <span>{product.sku}</span>
                  </div>

                  <div className="stock-quantity">
                    <strong>{product.quantity}</strong>
                    <span>Left</span>
                  </div>
                </div>
              ))
            ) : (
              <p>No low-stock products. Your inventory looks good!</p>
            )}
          </div>

          <button
            className="text-button"
            onClick={() => setActivePage("Inventory")}
          >
            Manage inventory <ArrowUpRight size={16} />
          </button>
        </div>
      </section>

      <div className="dashboard-footer">
        <span>StockWise Inventory Management</span>
        <span>Live business data · December 2026</span>
      </div>
    </>
  );
}

function App() {
  const { isAuthenticated, logout } = useAuth();

  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <div className="app-layout">
      <div className={`sidebar-container ${sidebarOpen ? "sidebar-open" : ""}`}>
        <Sidebar
          activePage={activePage}
          setActivePage={(page) => {
            setActivePage(page);
            setSidebarOpen(false);
          }}
          onLogout={logout}
        />
      </div>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="main-content">
        <Topbar
          activePage={activePage}
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
        />

        <div className="dashboard-content">
          {activePage === "Dashboard" ? (
            <Dashboard setActivePage={setActivePage} />
          ) : activePage === "Products" ? (
            <Products />
          ) : activePage === "Inventory" ? (
            <Inventory />
          ) : activePage === "Sales" ? (
            <Sales />
          ) : activePage === "Sales History" ? (
            <SalesHistory />
          ) : activePage === "Analytics" ? (
            <Analytics />
          ) : activePage === "Settings" ? (
            <Settings />
          ) : (
            <div className="coming-soon-card">
              <div className="coming-soon-icon">
                <Eye size={28} />
              </div>

              <h2>{activePage}</h2>

              <p>
                We're preparing this section. Its functionality will be
                connected to your StockWise backend as we build each module.
              </p>

              <button
                className="primary-button"
                onClick={() => setActivePage("Dashboard")}
              >
                Back to Dashboard
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
