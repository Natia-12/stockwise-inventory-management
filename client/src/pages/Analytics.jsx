import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Banknote,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../services/api";
import "./Analytics.css";

function formatCurrency(value = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function Analytics() {
  const [summary, setSummary] = useState(null);
  const [dailySales, setDailySales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/sales/analytics");

      if (!response.data?.success) {
        throw new Error("Unable to retrieve sales analytics.");
      }

      setSummary(response.data.summary || {});
      setDailySales(response.data.dailySales || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const timer = setTimeout(() => {
    fetchAnalytics();
  }, 0);

  return () => clearTimeout(timer);
}, [fetchAnalytics]);

  const stats = [
    {
      title: "Total Transactions",
      value: summary?.totalSales ?? 0,
      icon: ShoppingBag,
      color: "blue",
      description: "All recorded sales",
    },
    {
      title: "Total Revenue",
      value: formatCurrency(summary?.totalRevenue),
      icon: CircleDollarSign,
      color: "purple",
      description: "Revenue from all sales",
    },
    {
      title: "Paid Revenue",
      value: formatCurrency(summary?.paidRevenue),
      icon: CheckCircle2,
      color: "green",
      description: `${summary?.paidSales ?? 0} paid transactions`,
    },
    {
      title: "Pending Payments",
      value: formatCurrency(summary?.pendingAmount),
      icon: Clock3,
      color: "orange",
      description: `${summary?.pendingSales ?? 0} pending transactions`,
    },
    {
      title: "Average Sale Value",
      value: formatCurrency(summary?.averageSaleValue),
      icon: TrendingUp,
      color: "cyan",
      description: "Average per transaction",
    },
  ];

  const chartData = dailySales.map((item) => ({
    ...item,
    date: new Date(`${item._id}T12:00:00`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
  }));

  if (loading) {
    return (
      <div className="analytics-loading">
        <RefreshCw size={25} className="analytics-spinner" />
        <p>Loading business analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <Activity size={30} />
        <h3>Unable to load analytics</h3>
        <p>{error}</p>
        <button onClick={fetchAnalytics}>
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    );
  }

  return (
    <section className="analytics-page">
      <div className="analytics-heading">
        <div>
          <span className="analytics-eyebrow">BUSINESS PERFORMANCE</span>
          <h1>Analytics Overview</h1>
          <p>Monitor your sales performance and financial activity.</p>
        </div>

        <button className="analytics-refresh" onClick={fetchAnalytics}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="analytics-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article className="analytics-stat-card" key={stat.title}>
              <div className={`analytics-stat-icon ${stat.color}`}>
                <Icon size={21} />
              </div>

              <span className="analytics-stat-title">{stat.title}</span>

              <h2>{stat.value}</h2>

              <p>{stat.description}</p>
            </article>
          );
        })}
      </div>

      <div className="analytics-content-grid">
        <article className="analytics-chart-card">
          <div className="analytics-card-heading">
            <div>
              <h2>Sales Performance</h2>
              <p>Revenue generated over the last seven days</p>
            </div>

            <span className="analytics-period">
              <CalendarDays size={15} />
              Last 7 days
            </span>
          </div>

          {chartData.length > 0 ? (
            <div className="analytics-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 15, right: 15, left: 10, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="4 4"
                    vertical={false}
                    stroke="#edf0f5"
                  />

                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8490a5", fontSize: 12 }}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8490a5", fontSize: 12 }}
                    tickFormatter={(value) =>
                      value >= 1000
                        ? `${(value / 1000).toFixed(1)}k`
                        : value
                    }
                  />

                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(value),
                      "Revenue",
                    ]}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e8edf5",
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3978ee"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#3978ee" }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="analytics-empty">
              <Activity size={35} />
              <h3>No sales activity yet</h3>
              <p>Your daily revenue chart will appear when sales are recorded.</p>
            </div>
          )}
        </article>

        <article className="analytics-overview-card">
          <div className="analytics-card-heading">
            <div>
              <h2>Payment Overview</h2>
              <p>Transaction payment breakdown</p>
            </div>
            <Wallet size={21} className="analytics-overview-icon" />
          </div>

          <div className="payment-overview-item">
            <div className="payment-overview-label">
              <span>
                <span className="payment-dot paid-dot" />
                Paid transactions
              </span>
              <strong>{summary?.paidSales ?? 0}</strong>
            </div>

            <div className="payment-progress">
              <div
                className="paid-progress"
                style={{
                  width: `${
                    summary?.totalSales
                      ? (summary.paidSales / summary.totalSales) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="payment-overview-item">
            <div className="payment-overview-label">
              <span>
                <span className="payment-dot pending-dot" />
                Pending transactions
              </span>
              <strong>{summary?.pendingSales ?? 0}</strong>
            </div>

            <div className="payment-progress">
              <div
                className="pending-progress"
                style={{
                  width: `${
                    summary?.totalSales
                      ? (summary.pendingSales / summary.totalSales) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="analytics-total-box">
            <div>
              <Banknote size={19} />
              <span>Total transactions</span>
            </div>
            <strong>{summary?.totalSales ?? 0}</strong>
          </div>
        </article>
      </div>
    </section>
  );
}

export default Analytics;