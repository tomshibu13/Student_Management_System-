import React, { useState, useEffect } from "react";
import api from "../api/axios";
import "./SettingsPanel.css";

export default function SettingsPanel() {
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "indigo");
  const [mode, setMode] = useState(localStorage.getItem("mode") || "dark");
  const [blur, setBlur] = useState(Number(localStorage.getItem("blur")) || 16);
  const [layout, setLayout] = useState(localStorage.getItem("layout") || "expanded");

  // Profile states
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Change Password states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-mode", mode);
    localStorage.setItem("mode", mode);
  }, [mode]);

  useEffect(() => {
    document.documentElement.style.setProperty("--blur-amount", `${blur}px`);
    localStorage.setItem("blur", blur);
  }, [blur]);

  useEffect(() => {
    localStorage.setItem("layout", layout);
    window.dispatchEvent(new Event("layoutChange"));
  }, [layout]);

  // Fetch profile on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get("/auth/profile");
        if (res.data.success) {
          setProfile(res.data.user);
        }
      } catch (err) {
        console.error("Failed to load user profile", err);
      } finally {
        setLoadingProfile(false);
      }
    };
    fetchProfile();
  }, []);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordSuccess("");
    setPasswordError("");

    if (!newPassword) {
      return setPasswordError("New password cannot be empty.");
    }
    if (newPassword.length < 6) {
      return setPasswordError("Password must be at least 6 characters long.");
    }
    if (newPassword !== confirmPassword) {
      return setPasswordError("Confirm password does not match.");
    }

    try {
      setUpdatingPassword(true);
      const res = await api.put("/auth/change-password", { password: newPassword });
      if (res.data.success) {
        setPasswordSuccess("Password updated successfully!");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      console.error(err);
      setPasswordError(err.response?.data?.message || "Failed to update password.");
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="settings-container">
      <div className="settings-panel glass-card animated-fade">
        <div className="settings-header">
          <h2>⚙️ Configuration Hub</h2>
          <p>Customize your workspace interface</p>
        </div>

        <div className="settings-section">
          <h3>Theme Customization</h3>
          <div className="theme-options">
            {[
              { id: "indigo", label: "Default Indigo", color: "#6366f1" },
              { id: "royal", label: "Royal Blue", color: "#3b82f6" },
              { id: "emerald", label: "Emerald Mint", color: "#10b981" },
              { id: "purple", label: "Purple Haze", color: "#a855f7" },
              { id: "sunset", label: "Sunset Amber", color: "#f59e0b" }
            ].map(t => (
              <button
                key={t.id}
                className={`theme-btn ${theme === t.id ? "active" : ""}`}
                onClick={() => setTheme(t.id)}
                style={{ "--theme-color": t.color }}
              >
                <span className="color-dot" style={{ backgroundColor: t.color }}></span>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-section">
          <h3>Appearance Mode</h3>
          <div className="mode-toggle">
            <button
              className={`mode-btn ${mode === "light" ? "active" : ""}`}
              onClick={() => setMode("light")}
            >
              ☀️ Light Mode
            </button>
            <button
              className={`mode-btn ${mode === "dark" ? "active" : ""}`}
              onClick={() => setMode("dark")}
            >
              🌙 Dark Mode
            </button>
          </div>
        </div>



        <div className="settings-section">
          <h3>Sidebar Layout Style</h3>
          <div className="layout-toggle">
            <button
              className={`layout-btn ${layout === "expanded" ? "active" : ""}`}
              onClick={() => setLayout("expanded")}
            >
              📂 Expanded
            </button>
            <button
              className={`layout-btn ${layout === "collapsed" ? "active" : ""}`}
              onClick={() => setLayout("collapsed")}
            >
              📁 Collapsed
            </button>
          </div>
        </div>
      </div>

      {/* Profile & Security Card */}
      <div className="settings-panel glass-card animated-fade profile-security-panel">
        <div className="settings-header">
          <h2>👤 User Profile & Security</h2>
          <p>Manage your account credentials and details</p>
        </div>

        {loadingProfile ? (
          <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "20px 0" }}>
            Loading user credentials...
          </div>
        ) : profile ? (
          <div className="profile-details" style={{ marginBottom: "30px" }}>
            <div className="profile-detail-row">
              <span className="detail-label">Full Name</span>
              <span className="detail-value">{profile.name}</span>
            </div>
            <div className="profile-detail-row">
              <span className="detail-label">Email Address</span>
              <span className="detail-value">{profile.email}</span>
            </div>
            <div className="profile-detail-row">
              <span className="detail-label">Security Role</span>
              <span className="detail-value" style={{ textTransform: "capitalize", fontWeight: "700", color: "var(--primary)" }}>
                {profile.role === "superadmin" ? "👑 Super Admin" : profile.role === "admin" ? "🛡️ Admin" : profile.role === "teacher" ? "👨‍🏫 Teacher" : "🎓 Student"}
              </span>
            </div>
            <div className="profile-detail-row">
              <span className="detail-label">Member Since</span>
              <span className="detail-value">{new Date(profile.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>
        ) : (
          <div className="alert alert-danger">Failed to fetch profile details.</div>
        )}

        <div className="password-change-section">
          <h3>Change Security Password</h3>
          <form onSubmit={handlePasswordChange} style={{ marginTop: "15px" }}>
            <div className="form-group">
              <label>New Password</label>
              <input
                type="password"
                placeholder="••••••••"
                className="input-control"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: "20px" }}>
              <label>Confirm Password</label>
              <input
                type="password"
                placeholder="••••••••"
                className="input-control"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%" }}
              disabled={updatingPassword}
            >
              {updatingPassword ? "Updating Password..." : "Update Security Password"}
            </button>
          </form>

          {passwordSuccess && <div className="alert alert-success" style={{ marginTop: "15px" }}>{passwordSuccess}</div>}
          {passwordError && <div className="alert alert-danger" style={{ marginTop: "15px" }}>{passwordError}</div>}
        </div>
      </div>
    </div>
  );
}
