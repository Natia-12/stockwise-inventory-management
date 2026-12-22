import { useState } from "react";
import { User, ShieldCheck, Save, LockKeyhole, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./settings.css";

function Settings() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const handleProfileUpdate = async (event) => {
    event.preventDefault();

    setProfileMessage("");
    setProfileError("");

    try {
      setProfileLoading(true);

      const response = await api.put("/auth/profile", {
        name: name.trim(),
      });

      updateUser(response.data.user);

      setProfileMessage("Your profile was updated successfully.");
    } catch (error) {
      setProfileError(
        error.response?.data?.message || "Unable to update your profile."
      );
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError("Your new password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await api.patch("/auth/change-password", {
        currentPassword,
        newPassword,
      });

      setPasswordMessage(response.data.message);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPasswordError(
        error.response?.data?.message || "Unable to change your password."
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <h2>Settings</h2>
          <p>Manage your account information and security.</p>
        </div>
      </div>

      <div className="settings-layout">
        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon profile-settings-icon">
              <User size={21} />
            </div>

            <div>
              <h3>Profile Information</h3>
              <p>Manage your personal account details.</p>
            </div>
          </div>

          <form onSubmit={handleProfileUpdate}>
            <div className="settings-field">
              <label>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="settings-field">
              <label>Email Address</label>
              <input
                type="email"
                value={user?.email || ""}
                disabled
              />
              <small>Your registered email address.</small>
            </div>

            <div className="settings-field">
              <label>Account Role</label>
              <input
                type="text"
                value={user?.role || "staff"}
                disabled
              />
            </div>

            {profileMessage && (
              <div className="settings-success">{profileMessage}</div>
            )}

            {profileError && (
              <div className="settings-error">{profileError}</div>
            )}

            <button
              type="submit"
              className="settings-save-button"
              disabled={profileLoading}
            >
              <Save size={17} />
              {profileLoading ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon security-settings-icon">
              <ShieldCheck size={21} />
            </div>

            <div>
              <h3>Security Settings</h3>
              <p>Keep your StockWise account secure.</p>
            </div>
          </div>

          <form onSubmit={handlePasswordChange}>
            <div className="settings-field">
              <label>Current Password</label>

              <div className="password-input-wrapper">
                <input
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={(event) =>
                    setCurrentPassword(event.target.value)
                  }
                  placeholder="Enter current password"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  aria-label="Toggle current password visibility"
                >
                  {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="settings-field">
              <label>New Password</label>

              <div className="password-input-wrapper">
                <input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Enter new password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  aria-label="Toggle new password visibility"
                >
                  {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <small>Use at least 8 characters.</small>
            </div>

            <div className="settings-field">
              <label>Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm your new password"
                required
              />
            </div>

            {passwordMessage && (
              <div className="settings-success">{passwordMessage}</div>
            )}

            {passwordError && (
              <div className="settings-error">{passwordError}</div>
            )}

            <button
              type="submit"
              className="settings-save-button security-save-button"
              disabled={passwordLoading}
            >
              <LockKeyhole size={17} />
              {passwordLoading ? "Updating..." : "Change Password"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default Settings;