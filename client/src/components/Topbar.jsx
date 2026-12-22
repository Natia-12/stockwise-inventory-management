import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Search,
  ChevronDown,
  Menu,
  X,
  RefreshCw,
  Package,
  ShoppingCart,
  AlertTriangle,
  CheckCircle,
  Check,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const notificationIcons = {
  sale: ShoppingCart,
  low_stock: Package,
  out_of_stock: AlertTriangle,
  stock_restored: CheckCircle,
};

function Topbar({ activePage, onMenuClick }) {
  const { user } = useAuth();

  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const displayName = user?.name || "StockWise User";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const displayRole =
    user?.role === "admin" ? "Administrator" : "Staff Member";

  // Fetch persistent notifications from MongoDB.
  const fetchNotifications = useCallback(async () => {
    setLoadingNotifications(true);
    setNotificationError("");

    try {
      const response = await api.get("/notifications?page=1&limit=30");

      setNotifications(response.data.notifications || []);
      setUnreadCount(Number(response.data.unreadCount) || 0);
    } catch (error) {
      console.error("Notification loading error:", error);

      setNotificationError(
        "Unable to load notifications. Please try again."
      );
    } finally {
      setLoadingNotifications(false);
    }
  }, []);

  // Initial loading and automatic refresh every 60 seconds.
  useEffect(() => {
    const initialTimer = setTimeout(() => {
      fetchNotifications();
    }, 0);

    const refreshTimer = setInterval(() => {
      fetchNotifications();
    }, 60000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(refreshTimer);
    };
  }, [fetchNotifications]);

  const handleNotificationClick = () => {
    const shouldOpen = !showNotifications;

    setShowNotifications(shouldOpen);

    if (shouldOpen) {
      fetchNotifications();
    }
  };

  // Mark one notification as read in MongoDB.
  const markAsRead = async (notificationId) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Mark notification as read error:", error);
      setNotificationError(
        "Unable to update notification. Please try again."
      );
    }
  };

  // Mark every notification as read in MongoDB.
  const markAllAsRead = async () => {
    setMarkingAll(true);
    setNotificationError("");

    try {
      await api.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all notifications as read error:", error);

      setNotificationError(
        "Unable to mark notifications as read. Please try again."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="mobile-menu" onClick={onMenuClick}>
          <Menu size={22} />
        </button>

        <div>
          <p className="breadcrumb">Workspace / {activePage}</p>
          <h1>{activePage}</h1>
        </div>
      </div>

      <div className="topbar-right">
        <div className="search-box">
          <Search size={18} />
          <input type="text" placeholder="Search anything..." />
          <span>Ctrl K</span>
        </div>

        {/* Persistent Notification Center */}
        <div className="notification-wrapper">
          <button
            className="notification-button"
            aria-label="Notifications"
            aria-expanded={showNotifications}
            onClick={handleNotificationClick}
          >
            <Bell size={20} />

            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="notification-panel">
              <div className="notification-header">
                <div>
                  <h3>Notifications</h3>
                  <p>
                    {unreadCount} unread notification
                    {unreadCount === 1 ? "" : "s"}
                  </p>
                </div>

                <div className="notification-header-actions">
                  <button
                    type="button"
                    onClick={fetchNotifications}
                    disabled={loadingNotifications}
                    aria-label="Refresh notifications"
                    title="Refresh"
                  >
                    <RefreshCw
                      size={17}
                      className={
                        loadingNotifications ? "refresh-spinning" : ""
                      }
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    aria-label="Close notifications"
                    title="Close"
                  >
                    <X size={19} />
                  </button>
                </div>
              </div>

              {notifications.length > 0 && (
                <div className="notification-actions">
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    disabled={unreadCount === 0 || markingAll}
                  >
                    <Check size={14} />
                    {markingAll ? "Updating..." : "Mark all as read"}
                  </button>
                </div>
              )}

              <div className="notification-list">
                {loadingNotifications && notifications.length === 0 ? (
                  <div className="notification-empty">
                    <RefreshCw
                      size={25}
                      className="refresh-spinning"
                    />
                    <p>Loading notifications...</p>
                  </div>
                ) : notificationError && notifications.length === 0 ? (
                  <div className="notification-empty notification-error">
                    <AlertTriangle size={27} />
                    <p>{notificationError}</p>

                    <button onClick={fetchNotifications}>
                      Try Again
                    </button>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="notification-empty">
                    <CheckCircle size={30} />
                    <h4>You're all caught up!</h4>
                    <p>No new notifications.</p>
                  </div>
                ) : (
                  notifications.map((notification) => {
                    const Icon =
                      notificationIcons[notification.type] || Bell;

                    const isRead = notification.isRead;

                    return (
                      <div
                        className={`notification-item ${notification.type} ${
                          isRead
                            ? "notification-read"
                            : "notification-unread"
                        }`}
                        key={notification._id}
                      >
                        <div className="notification-item-icon">
                          <Icon size={19} />
                        </div>

                        <div className="notification-item-content">
                          <strong>{notification.title}</strong>
                          <p>{notification.message}</p>

                          <span>
                            {new Date(
                              notification.createdAt
                            ).toLocaleString()}
                          </span>

                          {!isRead && (
                            <button
                              type="button"
                              onClick={() => markAsRead(notification._id)}
                              className="notification-mark-read"
                              title="Mark as read"
                            >
                              <Check size={13} />
                              Mark as read
                            </button>
                          )}
                        </div>

                        {!isRead && (
                          <span
                            className="unread-indicator"
                            title="Unread"
                          ></span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="notification-footer">
                StockWise Notification Center
              </div>
            </div>
          )}
        </div>

        <div className="topbar-user">
          <div className="profile-avatar">{initials}</div>

          <div className="topbar-user-info">
            <strong>{displayName}</strong>
            <span>{displayRole}</span>
          </div>

          <ChevronDown size={17} />
        </div>
      </div>
    </header>
  );
}

export default Topbar;