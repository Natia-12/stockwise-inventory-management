import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const salesData = [
  { day: "Mon", sales: 12000 },
  { day: "Tue", sales: 18500 },
  { day: "Wed", sales: 15000 },
  { day: "Thu", sales: 26000 },
  { day: "Fri", sales: 22000 },
  { day: "Sat", sales: 34000 },
  { day: "Sun", sales: 29000 },
];

function SalesChart() {
  return (
    <div className="sales-chart-card">
      <div className="chart-header">
        <div>
          <h3>Sales Overview</h3>
          <p>Weekly sales performance · Preview data</p>
        </div>

        <select defaultValue="7">
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={salesData}
            margin={{ top: 15, right: 10, left: 5, bottom: 0 }}
          >
            <defs>
              <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4F8DF7" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#4F8DF7" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9EEF5" />

            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#8994A5", fontSize: 12 }}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#8994A5", fontSize: 12 }}
              tickFormatter={(value) => `${value / 1000}k`}
            />

            <Tooltip
              formatter={(value) => [`ETB ${Number(value).toLocaleString()}`, "Sales"]}
              contentStyle={{
                borderRadius: "10px",
                border: "1px solid #E9EEF5",
              }}
            />

            <Area
              type="monotone"
              dataKey="sales"
              stroke="#4F8DF7"
              strokeWidth={3}
              fill="url(#salesGradient)"
              activeDot={{ r: 6 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default SalesChart;