import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import api from "../api/axios";
import SettingsPanel from "../components/SettingsPanel";
import "./Dashboard.css";

function SuperAdminDashboard() {
  const location = useLocation();
  const userName = localStorage.getItem("userName") || "Super Admin";

  const getActiveTab = () => {
    const params = new URLSearchParams(location.search);
    return params.get("tab") || "overview";
  };

  const activeTab = getActiveTab();

  // Statistics State
  const [stats, setStats] = useState({
    studentsCount: 0,
    teachersCount: 0,
    adminsCount: 0,
    coursesCount: 0
  });
  const [loadingStats, setLoadingStats] = useState(true);

  // Activities State
  const [activities, setActivities] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(true);

  // Admin CRUD State
  const [admins, setAdmins] = useState([]);
  const [adminForm, setAdminForm] = useState({ name: "", email: "", password: "" });
  const [adminFormSuccess, setAdminFormSuccess] = useState("");
  const [adminFormError, setAdminFormError] = useState("");
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  // Fetch Dashboard Metrics
  const fetchDashboardMetrics = async () => {
    try {
      setLoadingStats(true);
      const studentRes = await api.get("/students?limit=1");
      const studentsCount = studentRes.data.total || 0;

      const courseRes = await api.get("/courses");
      const coursesCount = courseRes.data.courses?.length || 0;

      const teacherRes = await api.get("/teachers");
      const teachersCount = teacherRes.data.teachers?.length || 0;

      const adminRes = await api.get("/auth/users?role=admin");
      const adminsCount = adminRes.data.users?.length || 0;
      setAdmins(adminRes.data.users || []);

      setStats({
        studentsCount,
        teachersCount,
        adminsCount,
        coursesCount
      });
      setLoadingStats(false);
    } catch (err) {
      console.error("Failed to load super admin stats", err);
      setLoadingStats(false);
    }
  };

  // Fetch Audit Logs
  const fetchAuditLogs = async () => {
    try {
      setLoadingActivities(true);
      const res = await api.get("/audit-logs?limit=8");
      setActivities(res.data.logs || []);
      setLoadingActivities(false);
    } catch (err) {
      console.error("Failed to load audit logs", err);
      setLoadingActivities(false);
    }
  };

  useEffect(() => {
    fetchDashboardMetrics();
    fetchAuditLogs();
  }, [activeTab]);

  // Periodic refresh
  useEffect(() => {
    const timer = setInterval(() => {
      fetchDashboardMetrics();
      fetchAuditLogs();
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Admin Creation
  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setAdminFormSuccess("");
    setAdminFormError("");

    if (!adminForm.name.trim() || !adminForm.email.trim() || !adminForm.password.trim()) {
      setAdminFormError("All input fields are required.");
      return;
    }

    try {
      setLoadingAdmins(true);
      const res = await api.post("/auth/users", {
        name: adminForm.name,
        email: adminForm.email,
        password: adminForm.password,
        role: "admin"
      });

      if (res.data.success) {
        setAdminFormSuccess("Administrator account created successfully!");
        setAdminForm({ name: "", email: "", password: "" });
        fetchDashboardMetrics();
      }
    } catch (err) {
      console.error(err);
      setAdminFormError(err.response?.data?.message || "Failed to create administrator user account.");
    } finally {
      setLoadingAdmins(false);
    }
  };

  // Admin Deletion
  const handleAdminDelete = async (id, name) => {
    const confirmDelete = window.confirm(`Are you sure you want to delete administrator account: ${name}?`);
    if (!confirmDelete) return;

    try {
      const res = await api.delete(`/auth/users/${id}`);
      if (res.data.success) {
        alert("Admin account deleted successfully.");
        fetchDashboardMetrics();
      }
    } catch (err) {
      console.error(err);
      alert("Failed to delete admin account.");
    }
  };

  return (
    <div className="super-dashboard" style={{ display: "block", minHeight: "auto", background: "transparent" }}>
      <div className="main-content" style={{ padding: 0, maxWidth: "100%", margin: 0 }}>
        <div className="header" style={{ marginBottom: "25px" }}>
          <h1>Welcome, {userName} 👋</h1>
          <p>Super Administrator Control Center</p>
        </div>

        {activeTab === "overview" && (
          <div className="animated-fade">
            {/* Stats Cards */}
            <div className="stats-grid">
              <div className="card">
                <h3>Total Students</h3>
                <h2>{loadingStats ? "..." : stats.studentsCount}</h2>
                <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Enrolled in directory</span>
              </div>

              <div className="card">
                <h3>Total Teachers</h3>
                <h2>{loadingStats ? "..." : stats.teachersCount}</h2>
                <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Active faculty members</span>
              </div>

              <div className="card">
                <h3>Total Admins</h3>
                <h2>{loadingStats ? "..." : stats.adminsCount}</h2>
                <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Co-administrators active</span>
              </div>

              <div className="card">
                <h3>Total Courses</h3>
                <h2>{loadingStats ? "..." : stats.coursesCount}</h2>
                <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Registered programs</span>
              </div>
            </div>

            {/* Activities */}
            <div className="activity-card" style={{ marginTop: "25px" }}>
              <h2>Recent System Activities (Database Logs)</h2>
              {loadingActivities ? (
                <p style={{ padding: "15px", color: "var(--text-muted)" }}>Retrieving audit log stream...</p>
              ) : (
                <ul style={{ listStyle: "none", marginTop: "15px" }}>
                  {activities.map((log) => (
                    <li key={log._id} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-color)", fontSize: "13.5px" }}>
                      <span>
                        <strong style={{ color: "#6366f1", marginRight: "8px" }}>[{log.action}]</strong>{" "}
                        <span style={{ color: "var(--text-light)" }}>{log.description}</span>
                      </span>
                      <span style={{ color: "var(--text-muted)", fontSize: "11.5px" }}>
                        {new Date(log.createdAt).toLocaleTimeString()} ({log.userEmail})
                      </span>
                    </li>
                  ))}
                  {activities.length === 0 && (
                    <li style={{ padding: "20px 0", textAlign: "center", color: "var(--text-muted)" }}>No activities logged in the database yet.</li>
                  )}
                </ul>
              )}
            </div>
          </div>
        )}

        {activeTab === "admins" && (
          <div className="animated-fade" style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "25px" }}>
            {/* Left: Admins Table */}
            <div className="glass-card" style={{ padding: "25px" }}>
              <h2 style={{ fontSize: "16px", marginBottom: "20px", borderBottom: "1px solid var(--border-color)", paddingBottom: "10px" }}>🛡️ Administrator Accounts</h2>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13.5px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)" }}>
                      <th style={{ padding: "10px" }}>Name</th>
                      <th style={{ padding: "10px" }}>Email</th>
                      <th style={{ padding: "10px", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.map((adm) => (
                      <tr key={adm._id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                        <td style={{ padding: "12px 10px" }}><strong>{adm.name}</strong></td>
                        <td style={{ padding: "12px 10px" }}><code>{adm.email}</code></td>
                        <td style={{ padding: "12px 10px", textAlign: "right" }}>
                          <button 
                            className="btn btn-small"
                            onClick={() => handleAdminDelete(adm._id, adm.name)}
                            disabled={adm.email === "superadmin@gmail.com"}
                            style={{ backgroundColor: "rgba(239, 68, 68, 0.12)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#fca5a5", cursor: adm.email === "superadmin@gmail.com" ? "not-allowed" : "pointer" }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {admins.length === 0 && (
                      <tr>
                        <td colSpan="3" style={{ padding: "20px", textAlign: "center", color: "var(--text-muted)" }}>No administrator accounts found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right: Add Admin Form */}
            <div className="glass-card" style={{ padding: "25px", height: "fit-content" }}>
              <h2 style={{ fontSize: "16px", marginBottom: "20px", borderBottom: "1px solid var(--border-color)", paddingBottom: "10px" }}>➕ Create Administrator Account</h2>
              <form onSubmit={handleAdminSubmit}>
                <div style={{ marginBottom: "15px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "13.5px" }}>Full Name</label>
                  <input 
                    type="text" 
                    placeholder="Enter name"
                    className="input-control" 
                    style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid var(--border-color)", background: "rgba(0,0,0,0.2)", color: "white" }}
                    value={adminForm.name}
                    onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                    required
                  />
                </div>
                <div style={{ marginBottom: "15px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "13.5px" }}>Email Address</label>
                  <input 
                    type="email" 
                    placeholder="Enter email"
                    className="input-control" 
                    style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid var(--border-color)", background: "rgba(0,0,0,0.2)", color: "white" }}
                    value={adminForm.email}
                    onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                    required
                  />
                </div>
                <div style={{ marginBottom: "20px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "13.5px" }}>Default Password</label>
                  <input 
                    type="password" 
                    placeholder="Enter password"
                    className="input-control" 
                    style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid var(--border-color)", background: "rgba(0,0,0,0.2)", color: "white" }}
                    value={adminForm.password}
                    onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                    required
                  />
                </div>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={loadingAdmins}
                  style={{ width: "100%", padding: "12px", borderRadius: "6px", fontWeight: "600", cursor: "pointer" }}
                >
                  {loadingAdmins ? "Creating Account..." : "Create Admin User"}
                </button>
              </form>

              {adminFormSuccess && <div style={{ marginTop: "15px", padding: "10px", backgroundColor: "rgba(16,185,129,0.15)", border: "1px solid #10b981", borderRadius: "6px", color: "#6ee7b7", fontSize: "13px", textAlign: "center" }}>{adminFormSuccess}</div>}
              {adminFormError && <div style={{ marginTop: "15px", padding: "10px", backgroundColor: "rgba(239,68,68,0.15)", border: "1px solid #ef4444", borderRadius: "6px", color: "#fca5a5", fontSize: "13px", textAlign: "center" }}>{adminFormError}</div>}
            </div>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="animated-fade">
            <SettingsPanel />
          </div>
        )}
      </div>
    </div>
  );
}

export default SuperAdminDashboard;