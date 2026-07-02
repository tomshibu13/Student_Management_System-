import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../api/axios";
import { DepartmentStatsChart, EnrollmentMetricsChart } from "../components/SvgCharts";
import SettingsPanel from "../components/SettingsPanel";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  
  // Dynamic stats
  const [students, setStudents] = useState([]);
  const [coursesCount, setCoursesCount] = useState(0);
  const [enrolledCount, setEnrolledCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  // Real database logs
  const [logs, setLogs] = useState([]);
  const [logsLimit, setLogsLimit] = useState(100);

  // Broadcast system
  const [broadcastForm, setBroadcastForm] = useState({
    message: "",
    recipientRole: "all",
    type: "info"
  });
  const [broadcastSuccess, setBroadcastSuccess] = useState("");
  const [broadcastError, setBroadcastError] = useState("");

  const userName = localStorage.getItem("userName") || "Admin";

  const fetchDashboardData = async () => {
    try {
      const studentRes = await api.get("/students?limit=100");
      const studentsList = studentRes.data.students || [];
      setStudents(studentsList);
      
      const honors = studentsList.filter(s => (Number(s.cgpa) || 0) >= 8.0).length;
      const passing = studentsList.filter(s => (Number(s.cgpa) || 0) >= 5.0 && (Number(s.cgpa) || 0) < 8.0).length;
      setEnrolledCount(honors);
      setPendingCount(passing);

      const courseRes = await api.get("/courses");
      setCoursesCount(courseRes.data.courses?.length || 0);

      // Fetch actual audit logs
      const logRes = await api.get(`/audit-logs?limit=${logsLimit}`);
      setLogs(logRes.data.logs || []);
    } catch (err) {
      console.error("Error fetching dashboard statistics", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [logsLimit]);

  // Periodic refresh
  useEffect(() => {
    const timer = setInterval(() => {
      fetchDashboardData();
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get("tab");
    if (tab) {
      setActiveTab(tab);
    } else {
      setActiveTab("overview");
    }
  }, [location.search]);

  const handleBroadcastSubmit = async (e) => {
    e.preventDefault();
    setBroadcastSuccess("");
    setBroadcastError("");
    if (!broadcastForm.message.trim()) {
      setBroadcastError("Broadcast message cannot be empty.");
      return;
    }

    try {
      const res = await api.post("/notifications", {
        message: broadcastForm.message,
        recipientRole: broadcastForm.recipientRole,
        type: broadcastForm.type,
        sender: "System Administrator"
      });

      if (res.data.success) {
        setBroadcastSuccess("Announcement broadcast successfully!");
        setBroadcastForm({ ...broadcastForm, message: "" });
        fetchDashboardData();
      } else {
        setBroadcastError("Failed to send broadcast.");
      }
    } catch (err) {
      console.error(err);
      setBroadcastError(err.response?.data?.message || "Failed to broadcast message.");
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  // Group by department
  const deptCounts = students.reduce((acc, curr) => {
    const dept = curr.department || "General";
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {});

  const departmentData = Object.keys(deptCounts).map(d => ({
    department: d,
    count: deptCounts[d]
  }));

  const honorsCount = students.filter(s => (Number(s.cgpa) || 0) >= 8.0).length;
  const passingCountVal = students.filter(s => (Number(s.cgpa) || 0) >= 5.0 && (Number(s.cgpa) || 0) < 8.0).length;
  const failingCount = students.filter(s => (Number(s.cgpa) || 0) < 5.0).length;

  const cgpaData = [
    { status: "Honors (>=8.0)", value: honorsCount },
    { status: "Pass (5.0-8.0)", value: passingCountVal },
    { status: "Fail (<5.0)", value: failingCount }
  ];

  return (
    <div className="admin-dashboard" style={{ display: "block", minHeight: "auto", background: "transparent" }}>
      {/* Main Content */}
      <div className="main-content" style={{ padding: 0, maxWidth: "100%", margin: 0 }}>
        <div className="header">
          <h1>Welcome Back, {userName} 👋</h1>
          <p>Student Management Admin Dashboard</p>
        </div>

        {activeTab === "overview" && (
          <div className="animated-fade">
            {/* Stats Cards */}
            <div className="stats-grid">
              <div className="card">
                <h3>Total Students</h3>
                <h2>{students.length}</h2>
              </div>

              <div className="card">
                <h3>Active Courses</h3>
                <h2>{coursesCount}</h2>
              </div>

              {/* <div className="card">
                <h3>Honors Students ({"\u2265"} 8.0)</h3>
                <h2>{enrolledCount}</h2>
              </div>

              <div className="card">
                <h3>Pass Students (5.0-8.0)</h3>
                <h2>{pendingCount}</h2>
              </div> */}
            </div>

            {/* Charts Section
            <div className="charts-section-grid" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "25px", marginBottom: "25px" }}>
              <div className="glass-card">
                <h3 style={{ marginBottom: "15px", fontFamily: "'Outfit', sans-serif" }}>Department-wise Distribution</h3>
                <DepartmentStatsChart data={departmentData} />
              </div>
              <div className="glass-card">
                <h3 style={{ marginBottom: "15px", fontFamily: "'Outfit', sans-serif" }}>CGPA Metrics</h3>
                <EnrollmentMetricsChart data={cgpaData} />
              </div>
            </div> */}

            {/* Recent Activities */}
            <div className="activity-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2>Recent System Activity (Live)</h2>
                <button 
                  onClick={() => setActiveTab("activity-logs")}
                  style={{ background: "transparent", border: "none", color: "#2563eb", cursor: "pointer", fontWeight: "600" }}
                >
                  View All logs →
                </button>
              </div>
              <ul style={{ listStyle: "none", marginTop: "15px" }}>
                {logs.slice(0, 5).map(l => (
                  <li key={l._id} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-color)", fontSize: "13.5px" }}>
                    <span>
                      <strong style={{ color: "#4f46e5" }}>[{l.action}]</strong>{" "}
                      <span style={{ color: "#334155" }}>{l.description}</span>
                    </span>
                    <span style={{ color: "#64748b", fontSize: "11.5px" }}>
                      {new Date(l.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} ({l.userEmail})
                    </span>
                  </li>
                ))}
                {logs.length === 0 && (
                  <li style={{ padding: "20px 0", textAlign: "center", color: "#64748b" }}>No recent audit activity found.</li>
                )}
              </ul>
            </div>
          </div>
        )}

        {activeTab === "broadcast" && (
          <div className="animated-fade">
            <div className="glass-card" style={{ maxWidth: "600px", margin: "0 auto", padding: "30px" }}>
              <h2 style={{ marginBottom: "20px", color: "#1e293b" }}>📢 Broadcast System Announcement</h2>
              <p style={{ color: "#64748b", marginBottom: "25px" }}>
                Send announcements that appear instantly on the dashboards of targeted users (Admins, Teachers, or Students).
              </p>

              <form onSubmit={handleBroadcastSubmit}>
                <div style={{ marginBottom: "20px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "14px", color: "#475569" }}>Target Audience</label>
                  <select 
                    style={{ width: "100%", padding: "12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px" }}
                    value={broadcastForm.recipientRole}
                    onChange={(e) => setBroadcastForm({ ...broadcastForm, recipientRole: e.target.value })}
                  >
                    <option value="all">Everyone (All users)</option>
                    <option value="student">All Students</option>
                    <option value="teacher">All Teachers</option>
                    <option value="admin">All Administrators</option>
                  </select>
                </div>

                <div style={{ marginBottom: "20px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "14px", color: "#475569" }}>Notification Type</label>
                  <select 
                    style={{ width: "100%", padding: "12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px" }}
                    value={broadcastForm.type}
                    onChange={(e) => setBroadcastForm({ ...broadcastForm, type: e.target.value })}
                  >
                    <option value="info">ℹ️ Information (Blue)</option>
                    <option value="success">✅ Success Alert (Green)</option>
                    <option value="warning">⚠️ Warning Alert (Orange)</option>
                  </select>
                </div>

                <div style={{ marginBottom: "25px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "14px", color: "#475569" }}>Announcement Message</label>
                  <textarea 
                    rows="4"
                    style={{ width: "100%", padding: "12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px", fontFamily: "inherit" }}
                    placeholder="Enter broadcast message here..."
                    value={broadcastForm.message}
                    onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
                  ></textarea>
                </div>

                <button 
                  type="submit" 
                  style={{ width: "100%", padding: "14px", background: "#4f46e5", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600", fontSize: "15px" }}
                >
                  📣 Broadcast Announcement
                </button>
              </form>

              {broadcastSuccess && (
                <div style={{ marginTop: "20px", padding: "12px", backgroundColor: "#dcfce7", color: "#15803d", borderRadius: "8px", textAlign: "center", fontSize: "14px" }}>
                  {broadcastSuccess}
                </div>
              )}
              {broadcastError && (
                <div style={{ marginTop: "20px", padding: "12px", backgroundColor: "#fee2e2", color: "#dc2626", borderRadius: "8px", textAlign: "center", fontSize: "14px" }}>
                  {broadcastError}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "activity-logs" && (
          <div className="animated-fade">
            <div className="glass-card" style={{ padding: "25px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h2>📜 Database Activity Audit Logs</h2>
                <div>
                  <label style={{ marginRight: "10px", fontSize: "14px", color: "var(--text-muted)" }}>Show limit:</label>
                  <select 
                    className="input-control"
                    style={{ padding: "6px 12px", width: "auto", fontSize: "13px" }}
                    value={logsLimit}
                    onChange={(e) => setLogsLimit(Number(e.target.value))}
                  >
                    <option value="50">50 records</option>
                    <option value="100">100 records</option>
                    <option value="250">250 records</option>
                  </select>
                </div>
              </div>

              <div style={{ overflowX: "auto", border: "1px solid var(--border-color)", borderRadius: "8px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13.5px" }}>
                  <thead>
                    <tr style={{ backgroundColor: "rgba(0, 0, 0, 0.15)", borderBottom: "1px solid var(--border-color)" }}>
                      <th style={{ padding: "12px", fontWeight: "600", color: "var(--text-main)" }}>Timestamp</th>
                      <th style={{ padding: "12px", fontWeight: "600", color: "var(--text-main)" }}>Action</th>
                      <th style={{ padding: "12px", fontWeight: "600", color: "var(--text-main)" }}>Operator Email</th>
                      <th style={{ padding: "12px", fontWeight: "600", color: "var(--text-main)" }}>Event Description</th>
                      <th style={{ padding: "12px", fontWeight: "600", color: "var(--text-main)" }}>Client IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((l) => (
                      <tr key={l._id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                        <td style={{ padding: "12px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                          {new Date(l.createdAt).toLocaleString()}
                        </td>
                        <td style={{ padding: "12px" }}>
                          <span style={{ 
                            padding: "4px 8px", 
                            borderRadius: "4px", 
                            fontSize: "11px", 
                            fontWeight: "700",
                            backgroundColor: l.action.startsWith("DELETE") ? "rgba(239, 68, 68, 0.15)" : l.action.startsWith("CREATE") ? "rgba(16, 185, 129, 0.15)" : "rgba(99, 102, 241, 0.15)",
                            color: l.action.startsWith("DELETE") ? "#fca5a5" : l.action.startsWith("CREATE") ? "#6ee7b7" : "#a5b4fc",
                            border: l.action.startsWith("DELETE") ? "1px solid rgba(239, 68, 68, 0.3)" : l.action.startsWith("CREATE") ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid rgba(99, 102, 241, 0.3)"
                          }}>
                            {l.action}
                          </span>
                        </td>
                        <td style={{ padding: "12px", color: "var(--text-light)" }}>{l.userEmail}</td>
                        <td style={{ padding: "12px", color: "var(--text-main)" }}>{l.description}</td>
                        <td style={{ padding: "12px", fontFamily: "monospace", color: "var(--text-muted)" }}>{l.ipAddress}</td>
                      </tr>
                    ))}
                    {logs.length === 0 && (
                      <tr>
                        <td colSpan="5" style={{ padding: "30px", textAlign: "center", color: "var(--text-muted)" }}>
                          No audit log records found in database.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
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

export default AdminDashboard;