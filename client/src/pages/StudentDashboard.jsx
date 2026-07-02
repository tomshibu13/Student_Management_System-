import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import api from "../api/axios";
import SettingsPanel from "../components/SettingsPanel";
import { DepartmentStatsChart, EnrollmentMetricsChart } from "../components/SvgCharts";
import "./StudentDashboard.css";

export default function StudentDashboard() {
  const location = useLocation();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [attendanceView, setAttendanceView] = useState("calendar");
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Notifications state
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Document state
  const [docName, setDocName] = useState("");
  const [docFile, setDocFile] = useState(null);
  const [docLoading, setDocLoading] = useState(false);
  const [docSuccess, setDocSuccess] = useState("");
  const [docError, setDocError] = useState("");

  const getLocalDateString = (dateObj) => {
    if (!dateObj) return "";
    const d = new Date(dateObj);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const date = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${date}`;
  };

  const getDbDateString = (dateInput) => {
    if (!dateInput) return "";
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().split('T')[0];
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const days = [];
    const startPadding = firstDay.getDay();
    for (let i = 0; i < startPadding; i++) {
      days.push(null);
    }
    
    const totalDays = lastDay.getDate();
    for (let d = 1; d <= totalDays; d++) {
      days.push(new Date(year, month, d));
    }
    
    return days;
  };

  const handlePrevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await api.get("/students/profile/me");
      setStudent(res.data.student);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load student profile");
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get("/notifications");
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error("Error fetching notifications", err);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchNotifications();
    
    // Poll notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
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

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => 
        prev.map(n => n._id === id ? { ...n, isRead: true } : n)
      );
    } catch (err) {
      console.error("Failed to mark read", err);
    }
  };

  const handleDocFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setDocFile(e.target.files[0]);
    }
  };

  const handleDocUpload = async (e) => {
    e.preventDefault();
    setDocSuccess("");
    setDocError("");

    if (!docFile || !docName.trim()) {
      setDocError("Please enter a document name and select a file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", docFile);
    formData.append("name", docName.trim());

    setDocLoading(true);

    try {
      const res = await api.post(`/students/${student._id}/documents`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data.success) {
        setDocSuccess("Document uploaded successfully!");
        setDocName("");
        setDocFile(null);
        setStudent(prev => ({
          ...prev,
          documents: res.data.documents
        }));
        document.getElementById("student-doc-input").value = "";
      }
    } catch (err) {
      console.error("Upload error", err);
      setDocError(err.response?.data?.message || "Failed to upload document.");
    } finally {
      setDocLoading(false);
    }
  };

  const handleDocDelete = async (docId) => {
    if (!window.confirm("Are you sure you want to delete this document?")) return;

    try {
      const res = await api.delete(`/students/${student._id}/documents/${docId}`);
      if (res.data.success) {
        setStudent(prev => ({
          ...prev,
          documents: res.data.documents
        }));
      }
    } catch (err) {
      console.error(err);
      alert("Failed to delete document.");
    }
  };

  if (loading) {
    return (
      <div className="student-dashboard-loading">
        <div className="spinner"></div>
        <p>Retrieving Academic Records...</p>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="student-dashboard-error glass-card">
        <h2>⚠️ Access Denied</h2>
        <p>{error || "No student record is associated with this login account."}</p>
        <button className="btn btn-primary" onClick={() => {
          localStorage.clear();
          window.location.href = "/login";
        }}>
          Return to Login
        </button>
      </div>
    );
  }

  // Prep Chart Data
  const firstSeriesChartData = (student.marks || [])
    .filter(m => (m.examType || "1st Series") === "1st Series")
    .map(m => ({
      department: m.subject,
      count: m.score
    }));

  const secondSeriesChartData = (student.marks || [])
    .filter(m => m.examType === "2nd Series")
    .map(m => ({
      department: m.subject,
      count: m.score
    }));

  const attendanceCounts = (student.attendance || []).reduce(
    (acc, curr) => {
      acc[curr.status] = (acc[curr.status] || 0) + 1;
      return acc;
    },
    { Present: 0, Absent: 0, Late: 0 }
  );

  const attendanceChartData = [
    { status: "Present", value: attendanceCounts.Present },
    { status: "Absent", value: attendanceCounts.Absent },
    { status: "Late", value: attendanceCounts.Late }
  ];

  const attendanceMap = (student.attendance || []).reduce((acc, curr) => {
    const dateStr = getDbDateString(curr.date);
    acc[dateStr] = curr.status;
    return acc;
  }, {});

  const totalClasses = (student.attendance || []).length;
  const presentOrLate = attendanceCounts.Present + attendanceCounts.Late;
  const attendanceRate = totalClasses > 0 ? Math.round((presentOrLate / totalClasses) * 100) : 0;

  const unreadNotifs = notifications.filter(n => !n.isRead);

  const logout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const getAPIFileUrl = (relativeUrl) => {
    return `http://localhost:5000${relativeUrl}`;
  };

  return (
    <div className="student-dashboard" style={{ display: "block", minHeight: "auto", background: "transparent" }}>
      {/* Main Content Area */}
      <div className="student-content" style={{ padding: 0, maxWidth: "100%", margin: 0 }}>
        <header className="content-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1>Welcome, {student.name} 👋</h1>
            <p>Roll Number: <code>{student.rollNumber}</code> | Course: {student.course?.courseName || "General"}</p>
          </div>

          {/* Real-time Notifications Bell */}
          <div className="notif-bell-container" style={{ position: "relative" }}>
            <button 
              className="notif-bell-btn" 
              onClick={() => setShowNotifications(!showNotifications)}
              style={{ background: "none", border: "none", fontSize: "22px", cursor: "pointer", position: "relative" }}
            >
              🔔
              {unreadNotifs.length > 0 && (
                <span className="notif-badge" style={{ position: "absolute", top: "-5px", right: "-5px", backgroundColor: "#ef4444", color: "white", borderRadius: "50%", padding: "2px 6px", fontSize: "10px", fontWeight: "700" }}>
                  {unreadNotifs.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="notif-dropdown glass-card" style={{ position: "absolute", right: 0, top: "40px", width: "320px", zIndex: 100, maxHeight: "350px", overflowY: "auto", padding: "15px", boxShadow: "0 10px 25px rgba(0,0,0,0.3)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "10px", marginBottom: "10px" }}>
                  <h4 style={{ margin: 0 }}>System Notifications</h4>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{unreadNotifs.length} unread</span>
                </div>
                {notifications.length === 0 ? (
                  <p style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "13px", padding: "10px 0" }}>No notifications at this time.</p>
                ) : (
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {notifications.map((n) => (
                      <li 
                        key={n._id} 
                        onClick={() => handleMarkAsRead(n._id)}
                        style={{ 
                          padding: "10px", 
                          borderBottom: "1px solid rgba(255,255,255,0.05)", 
                          fontSize: "13px", 
                          cursor: "pointer", 
                          borderRadius: "4px",
                          backgroundColor: n.isRead ? "transparent" : "rgba(255,255,255,0.05)",
                          marginBottom: "5px",
                          transition: "0.2s"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                          <strong style={{ 
                            color: n.type === "warning" ? "#f59e0b" : n.type === "success" ? "#10b981" : "#3b82f6" 
                          }}>{n.sender}</strong>
                          <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p style={{ margin: 0, color: n.isRead ? "var(--text-muted)" : "var(--text-main)" }}>{n.message}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </header>

        {activeTab === "overview" && (
          <div className="tab-pane animated-fade">
            {/* Quick Stats */}
            <div className="stats-grid">
              <div className="glass-card stat-card">
                <h3>Attendance Rate</h3>
                <h2>{totalClasses > 0 ? `${attendanceRate}%` : "No Log"}</h2>
                <span className="stat-meta">{attendanceCounts.Present} present, {attendanceCounts.Late} late of {totalClasses} classes</span>
              </div>
              <div className="glass-card stat-card">
                <h3>Recorded Grades</h3>
                <h2>{student.marks?.length || 0}</h2>
                <span className="stat-meta">Subjects evaluated this term</span>
              </div>
              <div className="glass-card stat-card">
                <h3>Current CGPA</h3>
                <h2>{student.cgpa !== undefined ? Number(student.cgpa).toFixed(2) : "0.00"}</h2>
                <span className="stat-meta">Cumulative grade point average</span>
              </div>
            </div>

            {/* Profile Overview */}
            <div className="student-profile-summary-grid">
              <div className="glass-card profile-details-card">
                <h2>Student Profile Details</h2>
                <div className="profile-info-rows">
                  <p><strong>Full Name:</strong> {student.name}</p>
                  <p><strong>Roll Number:</strong> <code>{student.rollNumber}</code></p>
                  <p><strong>Registered Email:</strong> {student.email}</p>
                  <p><strong>Academic Program:</strong> {student.course?.courseCode} - {student.course?.courseName}</p>
                  <p><strong>Department:</strong> {student.department || "General"}</p>
                  <p><strong>Mobile Number:</strong> {student.phone || "Not Provided"}</p>
                  <p><strong>Student Age:</strong> {student.age || "N/A"}</p>
                </div>
              </div>

              <div className="glass-card quick-grades-card">
                <h2>Grades & Subject Details</h2>
                {(() => {
                  const courseSubjects = student.course?.subjects || [];
                  return courseSubjects.length > 0 ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                      <div className="table-container" style={{ margin: 0, background: "rgba(0,0,0,0.1)", borderRadius: "8px", padding: "12px" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                          <thead>
                            <tr style={{ borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)" }}>
                              <th style={{ textAlign: "left", paddingBottom: "6px" }}>Subject Name</th>
                              <th style={{ textAlign: "center", paddingBottom: "6px" }}>1st Series</th>
                              <th style={{ textAlign: "center", paddingBottom: "6px" }}>2nd Series</th>
                            </tr>
                          </thead>
                          <tbody>
                            {courseSubjects.map((sub, idx) => {
                              const firstMark = (student.marks || []).find(
                                m => m.subject.toLowerCase() === sub.toLowerCase() && (m.examType || "1st Series") === "1st Series"
                              );
                              const secondMark = (student.marks || []).find(
                                m => m.subject.toLowerCase() === sub.toLowerCase() && m.examType === "2nd Series"
                              );
                              return (
                                <tr key={idx} style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.05)" }}>
                                  <td style={{ padding: "8px 0", fontWeight: "600" }}>{sub}</td>
                                  <td style={{ padding: "8px 0", textAlign: "center" }}>
                                    {firstMark ? (
                                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                        <span>{firstMark.score} / {firstMark.maxScore}</span>
                                        <span className={`grade-pct-badge ${firstMark.score >= (firstMark.maxScore * 0.5) ? "Pass" : "Fail"}`} style={{ fontSize: "9px", padding: "1px 4px" }}>
                                          {firstMark.score >= (firstMark.maxScore * 0.5) ? "Pass" : "Fail"}
                                        </span>
                                      </span>
                                    ) : (
                                      <span style={{ fontSize: "11px", color: "var(--text-muted)", fontStyle: "italic" }}>
                                        Pending
                                      </span>
                                    )}
                                  </td>
                                  <td style={{ padding: "8px 0", textAlign: "center" }}>
                                    {secondMark ? (
                                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                        <span>{secondMark.score} / {secondMark.maxScore}</span>
                                        <span className={`grade-pct-badge ${secondMark.score >= (secondMark.maxScore * 0.5) ? "Pass" : "Fail"}`} style={{ fontSize: "9px", padding: "1px 4px" }}>
                                          {secondMark.score >= (secondMark.maxScore * 0.5) ? "Pass" : "Fail"}
                                        </span>
                                      </span>
                                    ) : (
                                      <span style={{ fontSize: "11px", color: "var(--text-muted)", fontStyle: "italic" }}>
                                        Pending
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      {(firstSeriesChartData.length > 0 || secondSeriesChartData.length > 0) && (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px", marginTop: "20px" }}>
                          <div style={{ background: "rgba(255,255,255,0.01)", padding: "12px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.03)" }}>
                            <h4 style={{ textAlign: "center", marginBottom: "8px", fontSize: "12.5px", color: "var(--primary-light)", fontWeight: "600" }}>1st Series Exam</h4>
                            {firstSeriesChartData.length > 0 ? (
                              <DepartmentStatsChart data={firstSeriesChartData} />
                            ) : (
                              <p style={{ textAlign: "center", fontStyle: "italic", color: "var(--text-muted)", fontSize: "11px", padding: "15px" }}>No 1st Series marks.</p>
                            )}
                          </div>
                          <div style={{ background: "rgba(255,255,255,0.01)", padding: "12px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.03)" }}>
                            <h4 style={{ textAlign: "center", marginBottom: "8px", fontSize: "12.5px", color: "var(--primary-light)", fontWeight: "600" }}>2nd Series Exam</h4>
                            {secondSeriesChartData.length > 0 ? (
                              <DepartmentStatsChart data={secondSeriesChartData} />
                            ) : (
                              <p style={{ textAlign: "center", fontStyle: "italic", color: "var(--text-muted)", fontSize: "11px", padding: "15px" }}>No 2nd Series marks.</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="no-data-notice">No course subjects configured for {student.course?.courseName || "General"}.</p>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {activeTab === "academics" && (
          <div className="tab-pane animated-fade">
            <button 
              className="print-button"
              onClick={() => window.print()}
              style={{ float: "right", padding: "10px 18px", backgroundColor: "#3b82f6", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", marginBottom: "15px" }}
            >
              📄 Print / Save PDF Transcript
            </button>
            
            <div className="academics-detail-grid" style={{ clear: "both", gridTemplateColumns: "1fr" }}>
              <div className="glass-card grades-chart-card">
                <h2>Subject-wise Performance Charts</h2>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "25px", marginTop: "15px" }}>
                  <div style={{ background: "rgba(0,0,0,0.15)", padding: "15px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.03)" }}>
                    <h3 style={{ fontSize: "13.5px", marginBottom: "12px", color: "var(--primary-light)", textAlign: "center", fontWeight: "600" }}>1st Series Exam Performance</h3>
                    {firstSeriesChartData.length > 0 ? (
                      <DepartmentStatsChart data={firstSeriesChartData} />
                    ) : (
                      <p className="no-data-notice" style={{ textAlign: "center", padding: "20px" }}>No 1st Series records posted.</p>
                    )}
                  </div>
                  <div style={{ background: "rgba(0,0,0,0.15)", padding: "15px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.03)" }}>
                    <h3 style={{ fontSize: "13.5px", marginBottom: "12px", color: "var(--primary-light)", textAlign: "center", fontWeight: "600" }}>2nd Series Exam Performance</h3>
                    {secondSeriesChartData.length > 0 ? (
                      <DepartmentStatsChart data={secondSeriesChartData} />
                    ) : (
                      <p className="no-data-notice" style={{ textAlign: "center", padding: "20px" }}>No 2nd Series records posted.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="glass-card grades-table-card">
                <h2>Report Card Detail</h2>
                {student.marks && student.marks.length > 0 ? (
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>Subject</th>
                          <th>Exam Series</th>
                          <th>Score</th>
                          <th>Max Score</th>
                          <th>Percentage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {student.marks.map((m, idx) => {
                          const percentage = Math.round((m.score / m.maxScore) * 100);
                          return (
                            <tr key={idx}>
                              <td><strong>{m.subject}</strong></td>
                              <td>{m.examType || "1st Series"}</td>
                              <td>{m.score}</td>
                              <td>{m.maxScore}</td>
                              <td>
                                <span className={`grade-pct-badge ${percentage >= 80 ? "excellent" : percentage >= 50 ? "Pass" : "Fail"}`}>
                                  {percentage}%
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="no-data-notice">No report cards posted for this term.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "attendance" && (
          <div className="tab-pane animated-fade">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h2 style={{ margin: 0 }}>Attendance Tracker Overview</h2>
              <div style={{ display: "flex", gap: "10px" }}>
                <button 
                  onClick={() => setAttendanceView("calendar")}
                  style={{ 
                    padding: "8px 16px", 
                    borderRadius: "6px", 
                    border: "1px solid var(--border-color)", 
                    background: attendanceView === "calendar" ? "#3b82f6" : "rgba(255,255,255,0.05)",
                    color: "white",
                    cursor: "pointer",
                    fontWeight: "600"
                  }}
                >
                  📅 Calendar View
                </button>
                <button 
                  onClick={() => setAttendanceView("table")}
                  style={{ 
                    padding: "8px 16px", 
                    borderRadius: "6px", 
                    border: "1px solid var(--border-color)", 
                    background: attendanceView === "table" ? "#3b82f6" : "rgba(255,255,255,0.05)",
                    color: "white",
                    cursor: "pointer",
                    fontWeight: "600"
                  }}
                >
                  📋 Table View
                </button>
              </div>
            </div>

            {attendanceView === "calendar" ? (
              <div className="attendance-detail-grid">
                <div className="glass-card attendance-chart-card">
                  <h2>Attendance Distribution</h2>
                  {totalClasses > 0 ? (
                    <EnrollmentMetricsChart data={attendanceChartData} />
                  ) : (
                    <p className="no-data-notice">No attendance records documented.</p>
                  )}
                  
                  <div className="calendar-legend" style={{ marginTop: "30px" }}>
                    <div className="legend-item">
                      <div className="legend-dot present"></div>
                      <span>Present</span>
                    </div>
                    <div className="legend-item">
                      <div className="legend-dot late"></div>
                      <span>Late</span>
                    </div>
                    <div className="legend-item">
                      <div className="legend-dot absent"></div>
                      <span>Absent</span>
                    </div>
                  </div>
                </div>

                <div className="glass-card">
                  <div className="calendar-container" style={{ border: "none", padding: 0, marginTop: 0 }}>
                    <div className="calendar-header">
                      <h3>{currentMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h3>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button className="calendar-nav-btn" onClick={handlePrevMonth}>&lt;</button>
                        <button className="calendar-nav-btn" onClick={handleNextMonth}>&gt;</button>
                      </div>
                    </div>

                    <div className="calendar-grid">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(w => (
                        <div key={w} className="calendar-weekday">{w}</div>
                      ))}
                      {getDaysInMonth(currentMonth).map((day, idx) => {
                        if (day === null) {
                          return <div key={`empty-${idx}`} className="calendar-day padding-day"></div>;
                        }
                        const dateStr = getLocalDateString(day);
                        const status = attendanceMap[dateStr];
                        return (
                          <div key={dateStr} className={`calendar-day ${status ? status.toLowerCase() : ""}`} title={status ? `${dateStr}: ${status}` : dateStr}>
                            <span className="day-number">{day.getDate()}</span>
                            {status && <span className="day-status-label">{status[0]}</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="attendance-detail-grid">
                <div className="glass-card attendance-chart-card">
                  <h2>Attendance Distribution</h2>
                  {totalClasses > 0 ? (
                    <EnrollmentMetricsChart data={attendanceChartData} />
                  ) : (
                    <p className="no-data-notice">No attendance records documented.</p>
                  )}
                </div>

                <div className="glass-card attendance-log-card">
                  <h2>Complete Attendance History</h2>
                  {student.attendance && student.attendance.length > 0 ? (
                    <div className="table-container">
                      <table>
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Recorded Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {student.attendance.map((att, idx) => (
                            <tr key={idx}>
                              <td>{new Date(att.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td>
                              <td>
                                <span className={`att-badge ${att.status.toLowerCase()}`}>
                                  {att.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="no-data-notice">No attendance logs found.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "documents" && (
          <div className="tab-pane animated-fade">
            <div className="academics-detail-grid">
              {/* Document Upload Form */}
              <div className="glass-card">
                <h2>📤 Upload Student Document</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "13px", marginBottom: "20px" }}>
                  Upload academic certificates, ID cards, transcripts, or other enrollment verifications (PDF, JPEG, PNG).
                </p>

                <form onSubmit={handleDocUpload}>
                  <div className="form-group" style={{ marginBottom: "15px" }}>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "13.5px" }}>Document Name</label>
                    <input 
                      type="text" 
                      className="input-control" 
                      style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid var(--border-color)", background: "rgba(0,0,0,0.2)", color: "white" }}
                      placeholder="e.g. Identity Card, Mark Sheet" 
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: "20px" }}>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "13.5px" }}>Select File</label>
                    <input 
                      type="file" 
                      id="student-doc-input"
                      onChange={handleDocFileChange}
                      accept=".pdf,image/*"
                      style={{ color: "var(--text-muted)", fontSize: "13.5px" }}
                    />
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={docLoading || !docFile}
                    style={{ width: "100%", padding: "12px", borderRadius: "6px", fontWeight: "600" }}
                  >
                    {docLoading ? "Uploading..." : "Upload Document"}
                  </button>
                </form>

                {docSuccess && <div style={{ marginTop: "15px", padding: "10px", backgroundColor: "rgba(16,185,129,0.15)", border: "1px solid #10b981", borderRadius: "6px", color: "#6ee7b7", fontSize: "13px", textAlign: "center" }}>{docSuccess}</div>}
                {docError && <div style={{ marginTop: "15px", padding: "10px", backgroundColor: "rgba(239,68,68,0.15)", border: "1px solid #ef4444", borderRadius: "6px", color: "#fca5a5", fontSize: "13px", textAlign: "center" }}>{docError}</div>}
              </div>

              {/* Uploaded Documents List */}
              <div className="glass-card">
                <h2>📁 My Document Center</h2>
                {student.documents && student.documents.length > 0 ? (
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>Document</th>
                          <th>Uploaded</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {student.documents.map((d) => (
                          <tr key={d._id}>
                            <td>
                              <strong>{d.name}</strong>
                            </td>
                            <td style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                              {new Date(d.uploadedAt).toLocaleDateString()}
                            </td>
                            <td>
                              <div style={{ display: "flex", gap: "10px" }}>
                                <a 
                                  href={getAPIFileUrl(d.fileUrl)} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  style={{ padding: "4px 8px", backgroundColor: "rgba(59,130,246,0.2)", border: "1px solid #3b82f6", borderRadius: "4px", color: "#93c5fd", textDecoration: "none", fontSize: "12px" }}
                                >
                                  View
                                </a>
                                <button 
                                  onClick={() => handleDocDelete(d._id)}
                                  style={{ padding: "4px 8px", backgroundColor: "rgba(239,68,68,0.2)", border: "1px solid #ef4444", borderRadius: "4px", color: "#fca5a5", fontSize: "12px", cursor: "pointer" }}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="no-data-notice">No documents uploaded yet. Document files you upload will appear here.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="tab-pane animated-fade">
            <SettingsPanel />
          </div>
        )}
      </div>
    </div>
  );
}
