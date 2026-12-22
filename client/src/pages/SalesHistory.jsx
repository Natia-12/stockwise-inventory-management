import { useCallback, useEffect, useState } from "react";
import {
  Eye,
  Search,
  RefreshCw,
  X,
  Receipt,
  CalendarDays,
  User,
  Phone,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";

import api from "../services/api";
import "./SalesHistory.css";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    maximumFractionDigits: 2,
  }).format(amount || 0);

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

function SalesHistory() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [selectedSale, setSelectedSale] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const fetchSales = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/sales", {
        params: {
          search,
          page,
          limit: 10,
        },
      });

      const data = response.data;

      setSales(data.sales || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load sales history. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const timer = setTimeout(fetchSales, 350);

    return () => clearTimeout(timer);
  }, [fetchSales]);

  const viewSale = async (saleId) => {
    try {
      setDetailsLoading(true);
      setDetailsError("");
      setSelectedSale(null);

      const response = await api.get(`/sales/${saleId}`);

      setSelectedSale(response.data.sale);
    } catch (err) {
      setDetailsError(
        err.response?.data?.message ||
          "Unable to load invoice details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => {
    setSelectedSale(null);
    setDetailsError("");
  };

  return (
    <div className="sales-history-page">
      <section className="history-heading">
        <div>
          <span className="history-eyebrow">TRANSACTION RECORDS</span>
          <h1>Sales History</h1>
          <p>Track transactions and review customer invoices.</p>
        </div>

        <button
          className="history-refresh-button"
          onClick={fetchSales}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </section>

      <section className="history-summary">
        <div className="history-summary-card">
          <div className="history-summary-icon">
            <Receipt size={21} />
          </div>

          <div>
            <span>Total transactions</span>
            <strong>{total}</strong>
          </div>
        </div>

        <div className="history-summary-card">
          <div className="history-summary-icon revenue">
            <CreditCard size={21} />
          </div>

          <div>
            <span>Records displayed</span>
            <strong>{sales.length}</strong>
          </div>
        </div>
      </section>

      <section className="history-table-card">
        <div className="history-toolbar">
          <div>
            <h2>All Transactions</h2>
            <p>Review your store's sales records.</p>
          </div>

          <div className="history-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search invoice or customer..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />

            {search && (
              <button
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="history-error">
            {error}
          </div>
        )}

        <div className="history-table-wrapper">
          <table className="history-table">
            <thead>
              <tr>
                <th>INVOICE</th>
                <th>CUSTOMER</th>
                <th>DATE</th>
                <th>AMOUNT</th>
                <th>PAYMENT</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="history-loading">
                    <LoaderCircle className="history-spinner" size={24} />
                    Loading transactions...
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan="7" className="history-empty">
                    <Receipt size={34} />
                    <strong>No sales found</strong>
                    <span>
                      Your completed transactions will appear here.
                    </span>
                  </td>
                </tr>
              ) : (
                sales.map((sale) => (
                  <tr key={sale._id}>
                    <td>
                      <span className="history-invoice">
                        {sale.invoiceNumber}
                      </span>
                    </td>

                    <td>
                      <strong className="history-customer">
                        {sale.customerName || "Walk-in Customer"}
                      </strong>
                    </td>

                    <td>{formatDate(sale.createdAt)}</td>

                    <td className="history-amount">
                      {formatCurrency(sale.totalAmount)}
                    </td>

                    <td>
                      <span className="history-payment">
                        {(sale.paymentMethod || "cash").replace("_", " ")}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`history-status ${
                          sale.paymentStatus === "paid"
                            ? "paid"
                            : "pending"
                        }`}
                      >
                        {sale.paymentStatus || "pending"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="history-view-button"
                        onClick={() => viewSale(sale._id)}
                        title="View invoice"
                        aria-label={`View invoice ${sale.invoiceNumber}`}
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="history-pagination">
          <span>
            Page {page} of {pages}
          </span>

          <div>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              <ChevronLeft size={18} />
              Previous
            </button>

            <button
              disabled={page >= pages || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {(detailsLoading || selectedSale || detailsError) && (
        <div
          className="invoice-modal-overlay"
          onClick={closeDetails}
        >
          <div
            className="invoice-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="invoice-modal-header">
              <div>
                <span>TRANSACTION DETAILS</span>
                <h2>Invoice</h2>
              </div>

              <button onClick={closeDetails} aria-label="Close invoice">
                <X size={21} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="invoice-loading">
                <LoaderCircle className="history-spinner" size={28} />
                Loading invoice details...
              </div>
            ) : detailsError ? (
              <div className="history-error">{detailsError}</div>
            ) : selectedSale ? (
              <div className="invoice-content">
                <div className="invoice-number-card">
                  <Receipt size={24} />
                  <div>
                    <span>Invoice number</span>
                    <strong>{selectedSale.invoiceNumber}</strong>
                  </div>
                </div>

                <div className="invoice-info-grid">
                  <div>
                    <User size={18} />
                    <span>Customer</span>
                    <strong>{selectedSale.customerName}</strong>
                  </div>

                  <div>
                    <Phone size={18} />
                    <span>Phone number</span>
                    <strong>{selectedSale.customerPhone || "Not provided"}</strong>
                  </div>

                  <div>
                    <CalendarDays size={18} />
                    <span>Date</span>
                    <strong>{formatDate(selectedSale.createdAt)}</strong>
                  </div>

                  <div>
                    <CreditCard size={18} />
                    <span>Payment</span>
                    <strong>
                      {selectedSale.paymentMethod?.replace("_", " ")}
                    </strong>
                  </div>
                </div>

                <h3 className="invoice-items-heading">Purchased Items</h3>

                <div className="invoice-items-table-wrapper">
                  <table className="invoice-items-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Subtotal</th>
                      </tr>
                    </thead>

                    <tbody>
                      {selectedSale.items?.map((item, index) => (
                        <tr key={item._id || index}>
                          <td>
                            <strong>{item.productName}</strong>
                            <small>{item.sku}</small>
                          </td>

                          <td>{item.quantity}</td>

                          <td>{formatCurrency(item.unitPrice)}</td>

                          <td>{formatCurrency(item.subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="invoice-total">
                  <span>Total Amount</span>
                  <strong>{formatCurrency(selectedSale.totalAmount)}</strong>
                </div>

                <div className="invoice-payment-status">
                  Payment status:
                  <span
                    className={`history-status ${
                      selectedSale.paymentStatus === "paid"
                        ? "paid"
                        : "pending"
                    }`}
                  >
                    {selectedSale.paymentStatus}
                  </span>
                </div>

                <button
                  className="invoice-close-button"
                  onClick={closeDetails}
                >
                  Close Invoice
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export default SalesHistory;
