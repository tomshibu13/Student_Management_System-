import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../api/axios";
import SettingsPanel from "../components/SettingsPanel";
import { DepartmentStatsChart } from "../components/SvgCharts";
import "./TeacherDashboard.css";

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState("overview");
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [viewAll, setViewAll] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("");

  // Marks state
  const [subjectScores, setSubjectScores] = useState({});
  const [subjectMaxScores, setSubjectMaxScores] = useState({});
  
  // Attendance state
  const [attendanceForm, setAttendanceForm] = useState({ date: new Date().toISOString().split("T")[0], status: "Present" });
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [attendanceView, setAttendanceView] = useState("calendar");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);
  
  // Student Form state
  const [studentForm, setStudentForm] = useState({
    name: "",
    course: "",
    rollNumber: "",
    age: "",
    email: "",
    phone: "",
    department: "",
    cgpa: ""
  });
  const [editingStudentId, setEditingStudentId] = useState(null);

  // Real-time notifications
  const [notifications, setNotifications] = useState([]);
  const [broadcastForm, setBroadcastForm] = useState({
    message: "",
    recipientRole: "student",
    type: "info"
  });
  const [broadcastSuccess, setBroadcastSuccess] = useState("");
  const [broadcastError, setBroadcastError] = useState("");

  const teacherName = localStorage.getItem("userName") || "Faculty Member";

  const fetchStudents = async () => {
    try {
      const res = await api.get(`/students?search=${search}&limit=100&viewAll=${viewAll}`);
      setStudents(res.data.students || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await api.get("/courses");
      setCourses(res.data.courses || []);
    } catch (err) {
      console.error(err);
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
    fetchStudents();
    fetchCourses();
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, [search, viewAll]);

  useEffect(() => {
    setSelectedCalendarDate(null);
  }, [selectedStudentId]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get("tab");
    if (tab) {
      setActiveTab(tab);
    } else {
      setActiveTab("overview");
    }
  }, [location.search]);

  const handleStudentFormChange = (e) => {
    setStudentForm({ ...studentForm, [e.target.name]: e.target.value });
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingStudentId) {
        await api.put(`/students/${editingStudentId}`, studentForm);
        alert("Student Updated Successfully");
      } else {
        const res = await api.post("/students", studentForm);
        alert(`Student Added! Temp Password is: ${res.data.defaultPassword}`);
      }
      setStudentForm({
        name: "",
        course: "",
        rollNumber: "",
        age: "",
        email: "",
        phone: "",
        department: "",
        cgpa: ""
      });
      setEditingStudentId(null);
      fetchStudents();
      setActiveTab("students");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Action failed");
    }
  };

  const handleEditStudent = (student) => {
    setEditingStudentId(student._id);
    setStudentForm({
      name: student.name,
      course: student.course?._id || "",
      rollNumber: student.rollNumber,
      age: student.age || "",
      email: student.email || "",
      phone: student.phone || "",
      department: student.department || "",
      cgpa: student.cgpa !== undefined ? student.cgpa : ""
    });
    setActiveTab("add-student");
  };

  const handleDeleteStudent = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;
    try {
      await api.delete(`/students/${id}`);
      fetchStudents();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveSubjectMark = async (subjectName, examType) => {
    if (!selectedStudentId) return alert("Please select a student first.");
    const key = `${subjectName}-${examType}`;
    const score = subjectScores[key];
    const maxScore = subjectMaxScores[key] !== undefined ? subjectMaxScores[key] : "100";
    if (score === undefined || score === "") return alert(`Please enter a score for ${subjectName} (${examType}).`);
    try {
      await api.put(`/students/${selectedStudentId}/marks`, {
        subject: subjectName,
        score: Number(score),
        maxScore: Number(maxScore),
        examType
      });
      alert(`Marks for "${subjectName} (${examType})" recorded successfully.`);
      setSubjectScores(prev => ({ ...prev, [key]: "" }));
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to submit grades.");
    }
  };

  const handleAddAttendance = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) return alert("Please select a student first.");
    try {
      await api.put(`/students/${selectedStudentId}/attendance`, attendanceForm);
      alert("Attendance logged successfully.");
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert("Failed to record attendance.");
    }
  };

  const handleBroadcastAnnouncement = async (e) => {
    e.preventDefault();
    setBroadcastSuccess("");
    setBroadcastError("");
    if (!broadcastForm.message.trim()) {
      setBroadcastError("Announcement message is required.");
      return;
    }

    try {
      const res = await api.post("/notifications", {
        message: broadcastForm.message,
        recipientRole: broadcastForm.recipientRole,
        type: broadcastForm.type,
        sender: `Professor ${teacherName}`
      });

      if (res.data.success) {
        setBroadcastSuccess("Announcement broadcast to students successfully!");
        setBroadcastForm({ ...broadcastForm, message: "" });
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
      setBroadcastError("Failed to publish broadcast announcement.");
    }
  };

  // Helper metrics
  const totalStudents = students.length;
  const avgCgpa = students.length > 0
    ? (students.reduce((sum, s) => sum + (Number(s.cgpa) || 0), 0) / students.length).toFixed(2)
    : "0.00";
  
  // Group by department for SVG
  const deptCounts = students.reduce((acc, curr) => {
    const dept = curr.department || "General";
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {});
  const deptChartData = Object.keys(deptCounts).map(d => ({ department: d, count: deptCounts[d] }));

  const selectedStudent = students.find(s => s._id === selectedStudentId);

  const calculateAttendancePercentageVal = (attArray) => {
    if (!attArray || attArray.length === 0) return 0;
    const present = attArray.filter(a => a.status === "Present" || a.status === "Late").length;
    return Math.round((present / attArray.length) * 100);
  };

  const calculateAttendancePercentage = (attArray) => {
    if (!attArray || attArray.length === 0) return "N/A";
    return `${calculateAttendancePercentageVal(attArray)}%`;
  };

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

  const handleCalendarDayClick = (dateStr, currentStatus) => {
    setSelectedCalendarDate(dateStr);
    setAttendanceForm(prev => ({
      ...prev,
      date: dateStr,
      status: currentStatus || "Present"
    }));
  };

  const handleQuickLogAttendance = async (status) => {
    if (!selectedStudentId || !selectedCalendarDate) return;
    try {
      await api.put(`/students/${selectedStudentId}/attendance`, {
        date: selectedCalendarDate,
        status
      });
      alert(`Attendance updated: ${status} for ${selectedCalendarDate}`);
      setSelectedCalendarDate(null);
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert("Failed to update attendance.");
    }
  };

  // Calculate course occupancy metrics
  const getCourseOccupancy = (courseId, capacity) => {
    const count = students.filter(s => s.course?._id === courseId).length;
    return { count, capacity, percent: capacity > 0 ? Math.round((count / capacity) * 100) : 0 };
  };

  const getAPIFileUrl = (relativeUrl) => {
    return `http://localhost:5000${relativeUrl}`;
  };

  const logout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  return (
    <div className="teacher-dashboard" style={{ display: "block", minHeight: "auto", background: "transparent" }}>
      {/* Main Content Area */}
      <div className="teacher-content" style={{ padding: 0, maxWidth: "100%", margin: 0 }}>
        <header className="content-header">
          <h1>Welcome, {teacherName} 👋</h1>
          <p>Logged in as Faculty Member</p>
        </header>

        {activeTab === "overview" && (
          <div className="tab-pane animated-fade">
            <div className="stats-grid">
              <div className="glass-card stat-card">
                <h3>Total Students</h3>
                <h2>{totalStudents}</h2>
                <span className="stat-meta">Active enrollment directory</span>
              </div>
              {/* <div className="glass-card stat-card">
                <h3>Average CGPA</h3>
                <h2>{avgCgpa}</h2>
                <span className="stat-meta">Active student average</span>
              </div> */}
              <div className="glass-card stat-card">
                <h3>Departments</h3>
                <h2>{deptChartData.length}</h2>
                <span className="stat-meta">Active academic divisions</span>
              </div>
            </div>

            <div className="charts-section-grid">
              <div className="glass-card chart-card">
                <h2>Department-wise Distribution</h2>
                <DepartmentStatsChart data={deptChartData} />
              </div>
              
              {/* Notifications Widget */}
              <div className="glass-card live-activity-card">
                <h2>Broadcast & Alert Feed</h2>
                <ul className="activity-list" style={{ maxHeight: "280px", overflowY: "auto" }}>
                  {notifications.map(n => (
                    <li key={n._id}>
                      <span className="activity-icon" style={{ color: n.type === "warning" ? "#f59e0b" : n.type === "success" ? "#10b981" : "#3b82f6" }}>📢</span>
                      <div className="activity-details">
                        <p><strong>{n.sender}:</strong> {n.message}</p>
                        <small>{new Date(n.createdAt).toLocaleDateString()} {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                      </div>
                    </li>
                  ))}
                  {notifications.length === 0 && (
                    <li style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>No alerts published.</li>
                  )}
                </ul>
              </div>
            </div>

            {/* Course Enrollment capacity monitor widget */}
            <div className="glass-card" style={{ marginTop: "25px", padding: "25px" }}>
              <h2>📚 Course Capacity Monitor</h2>
              <div className="course-occupancy-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px", marginTop: "15px" }}>
                {courses.map(c => {
                  const occupancy = getCourseOccupancy(c._id, c.capacity);
                  return (
                    <div key={c._id} style={{ border: "1px solid var(--border-color)", padding: "15px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.02)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                        <span style={{ fontWeight: "700" }}>{c.courseCode}</span>
                        <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>{occupancy.count} / {occupancy.capacity} Enrolled</span>
                      </div>
                      <p style={{ fontSize: "13px", margin: "0 0 10px 0", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.courseName}</p>
                      
                      {/* Capacity progress bar */}
                      <div style={{ width: "100%", height: "8px", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: "4px", overflow: "hidden" }}>
                        <div style={{ 
                          width: `${Math.min(occupancy.percent, 100)}%`, 
                          height: "100%", 
                          backgroundColor: occupancy.percent >= 90 ? "#ef4444" : occupancy.percent >= 75 ? "#f59e0b" : "#10b981", 
                          borderRadius: "4px" 
                        }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === "students" && (
          <div className="tab-pane animated-fade">
            <div className="glass-card directory-card">
              <div className="directory-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "15px" }}>
                <h2>Student Directory</h2>
                <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "14px", color: "var(--text-light)" }}>
                    <input 
                      type="checkbox" 
                      checked={viewAll} 
                      onChange={e => setViewAll(e.target.checked)}
                      style={{ cursor: "pointer" }}
                    />
                    🌐 View All Students
                  </label>
                  <input
                    type="text"
                    placeholder="Search students..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="input-control search-input"
                    style={{ margin: 0 }}
                  />
                </div>
              </div>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Roll Number</th>
                      <th>Department</th>
                      <th>Course</th>
                      <th>Email</th>
                      <th>Grades</th>
                      <th>Attendance</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map(s => (
                      <tr key={s._id}>
                        <td><strong>{s.name}</strong></td>
                        <td><code>{s.rollNumber}</code></td>
                        <td>{s.department || "General"}</td>
                        <td>{s.course?.courseName || "Unassigned"}</td>
                        <td>{s.email}</td>
                        <td>
                          {s.marks && s.marks.length > 0 ? (
                            <span className="badge-marks">{s.marks.length} Subjects</span>
                          ) : (
                            <span className="no-badge">No Marks</span>
                          )}
                        </td>
                        <td>
                          <span className={`att-badge ${calculateAttendancePercentageVal(s.attendance) >= 75 ? "present" : "absent"}`} style={{ padding: "4px 8px", borderRadius: "6px" }}>
                            {calculateAttendancePercentage(s.attendance)}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button className="btn-small" style={{ backgroundColor: "#10b981", border: "none", color: "white" }} onClick={() => navigate(`/students/${s._id}`)}>
                              View
                            </button>
                            <button className="btn-small edit" onClick={() => handleEditStudent(s)}>
                              Edit
                            </button>
                            <button className="btn-small" style={{ backgroundColor: "#8b5cf6", border: "none", color: "white" }} onClick={() => {
                              setSelectedStudentId(s._id);
                              setActiveTab("grading");
                            }}>
                              Grades
                            </button>
                            <button className="btn-small delete" onClick={() => handleDeleteStudent(s._id, s.name)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === "add-student" && (
          <div className="tab-pane animated-fade">
            <div className="glass-card form-container-card">
              <h2>{editingStudentId ? "Modify Student Details" : "Enroll New Student"}</h2>
              <p className="form-subtitle">Enrolling a student automatically provisions a student user account.</p>

              <form onSubmit={handleStudentSubmit} className="student-grid-form">
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    name="name"
                    required
                    value={studentForm.name}
                    onChange={handleStudentFormChange}
                    className="input-control"
                    placeholder="Enter name"
                  />
                </div>

                <div className="form-group">
                  <label>Roll Number</label>
                  <input
                    name="rollNumber"
                    required
                    value={studentForm.rollNumber}
                    onChange={handleStudentFormChange}
                    className="input-control"
                    placeholder="e.g. CS1024"
                  />
                </div>

                <div className="form-group">
                  <label>Academic Course</label>
                  <select
                    name="course"
                    required
                    value={studentForm.course}
                    onChange={handleStudentFormChange}
                    className="input-control"
                  >
                    <option value="">-- Choose Course --</option>
                    {courses.map(c => (
                      <option key={c._id} value={c._id}>
                        {c.courseCode} - {c.courseName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Age</label>
                  <input
                    name="age"
                    type="number"
                    value={studentForm.age}
                    onChange={handleStudentFormChange}
                    className="input-control"
                    placeholder="e.g. 20"
                  />
                </div>

                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    name="email"
                    type="email"
                    value={studentForm.email}
                    onChange={handleStudentFormChange}
                    className="input-control"
                    placeholder="Leave blank to auto-generate"
                  />
                </div>

                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    name="phone"
                    value={studentForm.phone}
                    onChange={handleStudentFormChange}
                    className="input-control"
                    placeholder="e.g. +91 9999999999"
                  />
                </div>

                <div className="form-group">
                  <label>Department</label>
                  <input
                    name="department"
                    value={studentForm.department}
                    onChange={handleStudentFormChange}
                    className="input-control"
                    placeholder="e.g. Computer Science"
                  />
                </div>

                <div className="form-group">
                  <label>CGPA</label>
                  <input
                    type="number"
                    name="cgpa"
                    step="0.01"
                    min="0"
                    max="10"
                    value={studentForm.cgpa}
                    onChange={handleStudentFormChange}
                    className="input-control"
                    placeholder="CGPA (0.00 - 10.00)"
                  />
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn btn-primary">
                    {editingStudentId ? "Update Student" : "Register Student"}
                  </button>
                  {editingStudentId && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setEditingStudentId(null);
                        setStudentForm({
                          name: "",
                          course: "",
                          rollNumber: "",
                          age: "",
                          email: "",
                          phone: "",
                          department: "",
                          cgpa: ""
                        });
                        setActiveTab("students");
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}

        {activeTab === "grading" && (
          <div className="tab-pane animated-fade">
            <div className="grading-grid">
              {/* Left Column: Select Student and display current records */}
              <div className="glass-card select-student-card">
                <h2>Select Student</h2>
                <div className="form-group">
                  <select
                    className="input-control"
                    value={selectedStudentId}
                    onChange={e => setSelectedStudentId(e.target.value)}
                  >
                    <option value="">-- Select a Student --</option>
                    {students.map(s => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({s.rollNumber})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedStudent ? (
                  <div className="student-detailed-view animated-fade">
                    <h3>{selectedStudent.name}</h3>
                    <p>Roll: <code>{selectedStudent.rollNumber}</code> | Course: {selectedStudent.course?.courseName}</p>
                    
                    <h4 style={{ marginTop: "20px" }}>Current Subject Grades</h4>
                    {selectedStudent.marks && selectedStudent.marks.length > 0 ? (
                      <table className="mini-table">
                        <thead>
                          <tr>
                            <th>Subject</th>
                            <th>Exam Series</th>
                            <th>Score</th>
                            <th>Max</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedStudent.marks.map((m, idx) => (
                            <tr key={idx}>
                              <td>{m.subject}</td>
                              <td>{m.examType || "1st Series"}</td>
                              <td>{m.score}</td>
                              <td>{m.maxScore}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="no-records-label">No grades recorded yet.</p>
                    )}

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px", marginBottom: "10px" }}>
                      <h4 style={{ margin: 0 }}>Attendance Log</h4>
                      <div style={{ display: "flex", gap: "5px" }}>
                        <button 
                          type="button"
                          className={`btn-small ${attendanceView === "calendar" ? "active" : ""}`}
                          onClick={() => setAttendanceView("calendar")}
                          style={{ padding: "3px 8px", fontSize: "11px", background: attendanceView === "calendar" ? "#3b82f6" : "rgba(255,255,255,0.05)", border: "1px solid var(--border-color)", color: "white", borderRadius: "4px", cursor: "pointer" }}
                        >
                          📅 Calendar
                        </button>
                        <button 
                          type="button"
                          className={`btn-small ${attendanceView === "list" ? "active" : ""}`}
                          onClick={() => setAttendanceView("list")}
                          style={{ padding: "3px 8px", fontSize: "11px", background: attendanceView === "list" ? "#3b82f6" : "rgba(255,255,255,0.05)", border: "1px solid var(--border-color)", color: "white", borderRadius: "4px", cursor: "pointer" }}
                        >
                          📋 List
                        </button>
                      </div>
                    </div>

                    <p>Calculated Rate: <strong style={{ color: calculateAttendancePercentageVal(selectedStudent.attendance) < 75 ? "#ef4444" : "#10b981" }}>{calculateAttendancePercentage(selectedStudent.attendance)}</strong></p>
                    {calculateAttendancePercentageVal(selectedStudent.attendance) < 75 && selectedStudent.attendance?.length > 0 && (
                      <div style={{ color: "#ef4444", fontSize: "12px", marginTop: "5px", marginBottom: "10px", fontWeight: "600" }}>
                        ⚠️ ALERT: Attendance is below minimum 75% requirement!
                      </div>
                    )}

                    {attendanceView === "calendar" ? (
                      <div className="teacher-attendance-calendar" style={{ marginTop: "10px" }}>
                        <div className="calendar-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                          <span style={{ fontSize: "13.5px", fontWeight: "700" }}>
                            {currentMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                          </span>
                          <div style={{ display: "flex", gap: "4px" }}>
                            <button type="button" className="calendar-nav-btn" onClick={handlePrevMonth} style={{ padding: "3px 8px", fontSize: "11px", cursor: "pointer" }}>&lt;</button>
                            <button type="button" className="calendar-nav-btn" onClick={handleNextMonth} style={{ padding: "3px 8px", fontSize: "11px", cursor: "pointer" }}>&gt;</button>
                          </div>
                        </div>

                        <div className="calendar-grid" style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px" }}>
                          {["S", "M", "T", "W", "T", "F", "S"].map((w, idx) => (
                            <div key={idx} className="calendar-weekday" style={{ fontSize: "10px", padding: "4px 0", textAlign: "center", fontWeight: "600", color: "var(--text-muted)" }}>{w}</div>
                          ))}
                          {getDaysInMonth(currentMonth).map((day, idx) => {
                            if (day === null) {
                              return <div key={`empty-${idx}`} className="calendar-day padding-day" style={{ aspectRatio: "1" }}></div>;
                            }
                            const dateStr = getLocalDateString(day);
                            const recordStatus = (selectedStudent.attendance || []).find(
                              att => getDbDateString(att.date) === dateStr
                            )?.status;
                            const isSelected = selectedCalendarDate === dateStr;
                            return (
                              <div 
                                key={dateStr} 
                                className={`calendar-day ${recordStatus ? recordStatus.toLowerCase() : ""} ${isSelected ? "selected" : ""}`}
                                onClick={() => handleCalendarDayClick(dateStr, recordStatus)}
                                title={`${dateStr}: ${recordStatus || "No log"}`}
                                style={{ 
                                  aspectRatio: "1", 
                                  cursor: "pointer", 
                                  position: "relative",
                                  display: "flex",
                                  flexDirection: "column",
                                  justifyContent: "center",
                                  alignItems: "center",
                                  padding: "2px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  backgroundColor: isSelected ? "rgba(59, 130, 246, 0.25)" : recordStatus === "Present" ? "rgba(16, 185, 129, 0.15)" : recordStatus === "Absent" ? "rgba(239, 68, 68, 0.15)" : recordStatus === "Late" ? "rgba(245, 158, 11, 0.15)" : "rgba(255, 255, 255, 0.02)",
                                  color: recordStatus === "Present" ? "#6ee7b7" : recordStatus === "Absent" ? "#fca5a5" : recordStatus === "Late" ? "#fde047" : "var(--text-main)",
                                  border: isSelected ? "2px solid #3b82f6" : recordStatus === "Present" ? "1px solid rgba(16, 185, 129, 0.4)" : recordStatus === "Absent" ? "1px solid rgba(239, 68, 68, 0.4)" : recordStatus === "Late" ? "1px solid rgba(245, 158, 11, 0.4)" : "1px solid rgba(255, 255, 255, 0.05)"
                                }}
                              >
                                <span className="day-number" style={{ fontWeight: isSelected ? "700" : "400" }}>{day.getDate()}</span>
                                {recordStatus && (
                                  <span 
                                    className={`day-status-dot ${recordStatus.toLowerCase()}`}
                                    style={{ 
                                      width: "4px", 
                                      height: "4px", 
                                      borderRadius: "50%", 
                                      marginTop: "2px",
                                      backgroundColor: recordStatus === "Present" ? "#10b981" : recordStatus === "Absent" ? "#ef4444" : "#f59e0b"
                                    }}
                                  ></span>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {selectedCalendarDate && (
                          <div className="quick-attendance-action animated-fade" style={{ marginTop: "12px", padding: "10px", border: "1px solid var(--border-color)", borderRadius: "8px", backgroundColor: "rgba(255,255,255,0.02)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                              <span style={{ fontSize: "11px", fontWeight: "600" }}>Log Attendance: <code style={{ color: "#3b82f6" }}>{selectedCalendarDate}</code></span>
                              <button 
                                type="button"
                                onClick={() => setSelectedCalendarDate(null)}
                                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "12px" }}
                              >
                                ✕
                              </button>
                            </div>
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button 
                                type="button" 
                                className="btn btn-small"
                                onClick={() => handleQuickLogAttendance("Present")}
                                style={{ flex: 1, backgroundColor: "rgba(16, 185, 129, 0.2)", border: "1px solid #10b981", color: "#6ee7b7", fontSize: "10px", padding: "4px", cursor: "pointer" }}
                              >
                                Present
                              </button>
                              <button 
                                type="button" 
                                className="btn btn-small"
                                onClick={() => handleQuickLogAttendance("Late")}
                                style={{ flex: 1, backgroundColor: "rgba(245, 158, 11, 0.2)", border: "1px solid #f59e0b", color: "#fde047", fontSize: "10px", padding: "4px", cursor: "pointer" }}
                              >
                                Late
                              </button>
                              <button 
                                type="button" 
                                className="btn btn-small"
                                onClick={() => handleQuickLogAttendance("Absent")}
                                style={{ flex: 1, backgroundColor: "rgba(239, 68, 68, 0.2)", border: "1px solid #ef4444", color: "#fca5a5", fontSize: "10px", padding: "4px", cursor: "pointer" }}
                              >
                                Absent
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      selectedStudent.attendance && selectedStudent.attendance.length > 0 ? (
                        <div className="attendance-history-badges" style={{ marginTop: "10px", display: "flex", flexWrap: "wrap", gap: "6px" }}>
                          {selectedStudent.attendance.slice(-12).map((att, idx) => {
                            const dateLabel = new Date(att.date).toLocaleDateString(undefined, {month: "short", day: "numeric"});
                            return (
                              <span key={idx} className={`att-badge ${att.status.toLowerCase()}`}>
                                {dateLabel}: {att.status}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="no-records-label">No attendance history logged.</p>
                      )
                    )}

                    {/* Document Uploads Viewer for Teachers */}
                    <h4 style={{ marginTop: "25px" }}>📁 Uploaded Documents Verification</h4>
                    {selectedStudent.documents && selectedStudent.documents.length > 0 ? (
                      <div className="table-container" style={{ marginTop: "10px" }}>
                        <table style={{ width: "100%", fontSize: "13px" }}>
                          <thead>
                            <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                              <th style={{ textAlign: "left", paddingBottom: "8px" }}>Doc Name</th>
                              <th style={{ textAlign: "right", paddingBottom: "8px" }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedStudent.documents.map(d => (
                              <tr key={d._id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                                <td style={{ padding: "6px 0" }}>{d.name}</td>
                                <td style={{ textAlign: "right", padding: "6px 0" }}>
                                  <a 
                                    href={getAPIFileUrl(d.fileUrl)} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    style={{ fontSize: "11px", color: "#3b82f6", textDecoration: "none", fontWeight: "600" }}
                                  >
                                    View / Verify File
                                  </a>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-records-label">No documents uploaded by this student.</p>
                    )}
                  </div>
                ) : (
                  <div className="no-student-selected-banner">
                    <p>Select a student to manage their academic grades and attendance records.</p>
                  </div>
                )}
              </div>

              {/* Right Column: Update Forms */}
              <div className="forms-column">
                <div className="glass-card sub-form-card">
                  <h2>Record Grades</h2>
                  {selectedStudent ? (
                    (() => {
                      const courseSubjects = selectedStudent.course?.subjects || [];
                      return courseSubjects.length > 0 ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: "15px", marginTop: "15px" }}>
                          {courseSubjects.map((sub, idx) => {
                            const firstMark = (selectedStudent.marks || []).find(
                              m => m.subject.toLowerCase() === sub.toLowerCase() && (m.examType || "1st Series") === "1st Series"
                            );
                            const secondMark = (selectedStudent.marks || []).find(
                              m => m.subject.toLowerCase() === sub.toLowerCase() && m.examType === "2nd Series"
                            );
                            return (
                              <div key={idx} style={{ background: "rgba(255,255,255,0.02)", padding: "12px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
                                <div style={{ fontWeight: "700", fontSize: "14px", marginBottom: "8px", color: "var(--primary-light)", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "4px" }}>
                                  {sub}
                                </div>
                                
                                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                  {/* 1st Series */}
                                  <div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                                      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>1st Series Exam</span>
                                      {firstMark ? (
                                        <span style={{ fontSize: "12px", color: "#10b981", fontWeight: "600" }}>
                                          Current: {firstMark.score} / {firstMark.maxScore || 100}
                                        </span>
                                      ) : (
                                        <span style={{ fontSize: "11px", color: "var(--text-muted)", fontStyle: "italic" }}>
                                          Not Graded
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                      <input 
                                        type="number"
                                        placeholder="Score"
                                        className="input-control"
                                        style={{ flex: 1, padding: "6px 10px", fontSize: "13px", height: "auto" }}
                                        value={subjectScores[`${sub}-1st Series`] || ""}
                                        onChange={e => setSubjectScores({ ...subjectScores, [`${sub}-1st Series`]: e.target.value })}
                                      />
                                      <input 
                                        type="number"
                                        placeholder="Max"
                                        className="input-control"
                                        style={{ width: "60px", padding: "6px 10px", fontSize: "13px", height: "auto" }}
                                        value={subjectMaxScores[`${sub}-1st Series`] !== undefined ? subjectMaxScores[`${sub}-1st Series`] : "100"}
                                        onChange={e => setSubjectMaxScores({ ...subjectMaxScores, [`${sub}-1st Series`]: e.target.value })}
                                      />
                                      <button
                                        type="button"
                                        className="btn btn-primary"
                                        style={{ padding: "6px 12px", fontSize: "12px", height: "auto", marginTop: 0 }}
                                        onClick={() => handleSaveSubjectMark(sub, "1st Series")}
                                      >
                                        Save
                                      </button>
                                    </div>
                                  </div>

                                  {/* 2nd Series */}
                                  <div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                                      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>2nd Series Exam</span>
                                      {secondMark ? (
                                        <span style={{ fontSize: "12px", color: "#10b981", fontWeight: "600" }}>
                                          Current: {secondMark.score} / {secondMark.maxScore || 100}
                                        </span>
                                      ) : (
                                        <span style={{ fontSize: "11px", color: "var(--text-muted)", fontStyle: "italic" }}>
                                          Not Graded
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                      <input 
                                        type="number"
                                        placeholder="Score"
                                        className="input-control"
                                        style={{ flex: 1, padding: "6px 10px", fontSize: "13px", height: "auto" }}
                                        value={subjectScores[`${sub}-2nd Series`] || ""}
                                        onChange={e => setSubjectScores({ ...subjectScores, [`${sub}-2nd Series`]: e.target.value })}
                                      />
                                      <input 
                                        type="number"
                                        placeholder="Max"
                                        className="input-control"
                                        style={{ width: "60px", padding: "6px 10px", fontSize: "13px", height: "auto" }}
                                        value={subjectMaxScores[`${sub}-2nd Series`] !== undefined ? subjectMaxScores[`${sub}-2nd Series`] : "100"}
                                        onChange={e => setSubjectMaxScores({ ...subjectMaxScores, [`${sub}-2nd Series`]: e.target.value })}
                                      />
                                      <button
                                        type="button"
                                        className="btn btn-primary"
                                        style={{ padding: "6px 12px", fontSize: "12px", height: "auto", marginTop: 0 }}
                                        onClick={() => handleSaveSubjectMark(sub, "2nd Series")}
                                      >
                                        Save
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="no-data-notice" style={{ marginTop: "15px" }}>No course subjects configured for this student's course.</p>
                      );
                    })()
                  ) : (
                    <p className="no-data-notice" style={{ marginTop: "15px" }}>Please select a student to record grades.</p>
                  )}
                </div>

                <div className="glass-card sub-form-card">
                  <h2>Log Attendance</h2>
                  <form onSubmit={handleAddAttendance}>
                    <div className="form-group">
                      <label>Calendar Date</label>
                      <input
                        type="date"
                        required
                        className="input-control"
                        value={attendanceForm.date}
                        onChange={e => setAttendanceForm({ ...attendanceForm, date: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Attendance Status</label>
                      <select
                        className="input-control"
                        value={attendanceForm.status}
                        onChange={e => setAttendanceForm({ ...attendanceForm, status: e.target.value })}
                      >
                        <option value="Present">Present (P)</option>
                        <option value="Absent">Absent (A)</option>
                        <option value="Late">Late (L)</option>
                      </select>
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "10px" }} disabled={!selectedStudentId}>
                      Submit Attendance Status
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "broadcast" && (
          <div className="tab-pane animated-fade">
            <div className="glass-card" style={{ maxWidth: "600px", margin: "0 auto", padding: "35px" }}>
              <h2>📢 Broadcast System Announcement</h2>
              <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "20px" }}>
                Send official alerts and broadcasts directly to the student portal dashboards.
              </p>

              <form onSubmit={handleBroadcastAnnouncement}>
                <div style={{ marginBottom: "15px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "14px" }}>Target Audience</label>
                  <select 
                    className="input-control"
                    value={broadcastForm.recipientRole}
                    onChange={(e) => setBroadcastForm({ ...broadcastForm, recipientRole: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "rgba(0,0,0,0.3)", color: "white" }}
                  >
                    <option value="student">🎓 All Students</option>
                    <option value="all">👥 Everyone (Students & Faculty)</option>
                  </select>
                </div>

                <div style={{ marginBottom: "15px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "14px" }}>Alert Type</label>
                  <select 
                    className="input-control"
                    value={broadcastForm.type}
                    onChange={(e) => setBroadcastForm({ ...broadcastForm, type: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "rgba(0,0,0,0.3)", color: "white" }}
                  >
                    <option value="info">ℹ️ Information Alert</option>
                    <option value="success">✅ Success Alert</option>
                    <option value="warning">⚠️ Urgent / Warning Alert</option>
                  </select>
                </div>

                <div style={{ marginBottom: "25px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "14px" }}>Broadcast Message</label>
                  <textarea 
                    rows="4"
                    className="input-control"
                    value={broadcastForm.message}
                    onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
                    style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "rgba(0,0,0,0.3)", color: "white", fontFamily: "inherit" }}
                    placeholder="Enter message details..."
                  ></textarea>
                </div>

                <button 
                  type="submit" 
                  className="btn btn-primary"
                  style={{ width: "100%", padding: "12px", borderRadius: "6px", fontWeight: "600" }}
                >
                  📣 Broadcast Announcement
                </button>
              </form>

              {broadcastSuccess && <div style={{ marginTop: "15px", padding: "10px", backgroundColor: "rgba(16,185,129,0.15)", border: "1px solid #10b981", borderRadius: "6px", color: "#6ee7b7", fontSize: "13px", textAlign: "center" }}>{broadcastSuccess}</div>}
              {broadcastError && <div style={{ marginTop: "15px", padding: "10px", backgroundColor: "rgba(239,68,68,0.15)", border: "1px solid #ef4444", borderRadius: "6px", color: "#fca5a5", fontSize: "13px", textAlign: "center" }}>{broadcastError}</div>}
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
