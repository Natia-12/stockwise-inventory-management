import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Receipt,
  BarChart3,
  Settings,
  LogOut,
  Warehouse,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Products", icon: Package },
  { name: "Inventory", icon: Boxes },
  { name: "Sales", icon: ShoppingCart },
  { name: "Sales History", icon: Receipt },
  { name: "Analytics", icon: BarChart3 },
];

function Sidebar({ activePage, setActivePage, onLogout }) {
  const { user } = useAuth();

  const displayName = user?.name || "StockWise User";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const displayRole =
    user?.role === "admin" ? "Administrator" : "Staff Member";

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Warehouse size={23} />
        </div>

        <div>
          <h2>StockWise</h2>
          <span>Inventory Management</span>
        </div>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">WORKSPACE</p>

        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => setActivePage(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <button
          className={`nav-item ${
            activePage === "Settings" ? "active" : ""
          }`}
          onClick={() => setActivePage("Settings")}
        >
          <Settings size={19} />
          <span>Settings</span>
        </button>

        <div className="sidebar-profile">
          <div className="profile-avatar">{initials}</div>

          <div className="profile-info">
            <strong>{displayName}</strong>
            <span>{displayRole}</span>
          </div>

          <button
            className="logout-button"
            onClick={onLogout}
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;