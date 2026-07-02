import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import "./StudentProfile.css";

function StudentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const role = localStorage.getItem("role");

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  // Marks state
  const [subjectScores, setSubjectScores] = useState({});
  const [subjectMaxScores, setSubjectMaxScores] = useState({});

  // Attendance state
  const [attendanceForm, setAttendanceForm] = useState({ 
    date: new Date().toISOString().split("T")[0], 
    status: "Present" 
  });
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [attendanceView, setAttendanceView] = useState("calendar");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);

  const fetchStudent = async () => {
    try {
      const res = await api.get(`/students/${id}`);
      setStudent(res.data.student);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudent();
  }, [id]);

  if (loading) {
    return (
      <div className="profile-container" style={{ padding: "40px" }}>
        <h2 style={{ color: "var(--text-muted)" }}>Loading student profile details...</h2>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="profile-container" style={{ padding: "40px" }}>
        <h2 style={{ color: "var(--danger)" }}>Student record not found.</h2>
        <button className="btn btn-secondary" style={{ marginTop: "15px" }} onClick={() => navigate(-1)}>
          Back
        </button>
      </div>
    );
  }

  const handleSaveSubjectMark = async (subjectName, examType) => {
    const key = `${subjectName}-${examType}`;
    const score = subjectScores[key];
    const maxScore = subjectMaxScores[key] !== undefined ? subjectMaxScores[key] : "100";
    if (score === undefined || score === "") return alert(`Please enter a score for ${subjectName} (${examType}).`);
    try {
      const res = await api.put(`/students/${id}/marks`, {
        subject: subjectName,
        score: Number(score),
        maxScore: Number(maxScore),
        examType
      });
      const newCgpa = res.data.student?.cgpa !== undefined ? Number(res.data.student.cgpa).toFixed(2) : null;
      alert(`✅ Marks saved for "${subjectName} (${examType})".${newCgpa !== null ? `\n📊 Updated CGPA: ${newCgpa}` : ""}`);
      setSubjectScores(prev => ({ ...prev, [key]: "" }));
      fetchStudent();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to submit grades.");
    }
  };


  const handleAddAttendance = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/students/${id}/attendance`, attendanceForm);
      alert("Attendance logged successfully.");
      fetchStudent();
    } catch (err) {
      console.error(err);
      alert("Failed to record attendance.");
    }
  };

  const handleQuickLogAttendance = async (status) => {
    if (!selectedCalendarDate) return;
    try {
      await api.put(`/students/${id}/attendance`, {
        date: selectedCalendarDate,
        status
      });
      alert(`Attendance updated: ${status} for ${selectedCalendarDate}`);
      setSelectedCalendarDate(null);
      fetchStudent();
    } catch (err) {
      console.error(err);
      alert("Failed to update attendance.");
    }
  };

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

  const getAPIFileUrl = (relativeUrl) => {
    return `http://localhost:5000${relativeUrl}`;
  };

  const isFacultyOrAdmin = ["superadmin", "admin", "teacher"].includes(role);

  return (
    <div className="profile-container">
      <div className="profile-top-bar">
        <button className="btn btn-secondary btn-back-nav" onClick={() => navigate(-1)}>
          ⬅️ Back to Directory
        </button>
        <span className="profile-header-meta">Detailed Student Workspace</span>
      </div>

      <div className="profile-grid">
        {/* Left Column: Student Details Card & Documents */}
        <div className="profile-sidebar-column">
          <div className="glass-card profile-card" style={{ width: "100%", maxWidth: "100%" }}>
            <h1>{student.name}</h1>
            <div className="profile-meta-info">
              <p><strong>Course:</strong> <span>{student.course?.courseName || "General"}</span></p>
              <p><strong>Roll Number:</strong> <span>{student.rollNumber}</span></p>
              <p><strong>Email Address:</strong> <span>{student.email}</span></p>
              <p><strong>Phone Number:</strong> <span>{student.phone || "N/A"}</span></p>
              <p><strong>Department:</strong> <span>{student.department || "General"}</span></p>
              <p><strong>Age:</strong> <span>{student.age || "N/A"}</span></p>
              <p><strong>CGPA:</strong> <span style={{ fontWeight: "700", color: "var(--primary-light)" }}>{student.cgpa !== undefined ? Number(student.cgpa).toFixed(2) : "0.00"}</span></p>
              <p><strong>Created:</strong> <span>{new Date(student.createdAt).toLocaleDateString()}</span></p>
            </div>
          </div>

          <div className="glass-card documents-card" style={{ marginTop: "25px" }}>
            <h2>📁 Uploaded Documents Verification</h2>
            {student.documents && student.documents.length > 0 ? (
              <div className="table-container" style={{ marginTop: "15px" }}>
                <table style={{ width: "100%", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "8px" }}>Doc Name</th>
                      <th style={{ textAlign: "right", paddingBottom: "8px" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {student.documents.map(d => (
                      <tr key={d._id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                        <td style={{ padding: "8px 0" }}>{d.name}</td>
                        <td style={{ textAlign: "right", padding: "8px 0" }}>
                          <a 
                            href={getAPIFileUrl(d.fileUrl)} 
                            target="_blank" 
                            rel="noreferrer"
                            style={{ fontSize: "11px", color: "var(--primary)", textDecoration: "none", fontWeight: "600" }}
                          >
                            Verify File
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="no-records-label" style={{ marginTop: "15px", color: "var(--text-muted)", fontSize: "13px", fontStyle: "italic" }}>
                No documents uploaded by this student.
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Grades and Attendance Logs */}
        <div className="profile-main-column">
          {/* Grades Card */}
          <div className="glass-card grades-management-card">
            <h2>📝 Subject Grades & Performance</h2>
            {(() => {
              const courseSubjects = student.course?.subjects || [];
              return courseSubjects.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "15px", marginTop: "15px" }}>
                  {courseSubjects.map((sub, idx) => {
                    const firstMark = (student.marks || []).find(
                      m => m.subject.toLowerCase() === sub.toLowerCase() && (m.examType || "1st Series") === "1st Series"
                    );
                    const secondMark = (student.marks || []).find(
                      m => m.subject.toLowerCase() === sub.toLowerCase() && m.examType === "2nd Series"
                    );
                    return (
                      <div key={idx} className="subject-grade-item" style={{ background: "rgba(255,255,255,0.02)", padding: "12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.04)" }}>
                        <div style={{ fontWeight: "700", fontSize: "14px", marginBottom: "10px", color: "var(--primary-light)", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "4px" }}>
                          {sub}
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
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
                            {isFacultyOrAdmin && (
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
                                  onClick={() => handleSaveSubjectMark(sub, "1st Series")}
                                  style={{ padding: "6px 14px", fontSize: "13px", borderRadius: "6px" }}
                                >
                                  Save
                                </button>
                              </div>
                            )}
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
                            {isFacultyOrAdmin && (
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
                                  onClick={() => handleSaveSubjectMark(sub, "2nd Series")}
                                  style={{ padding: "6px 14px", fontSize: "13px", borderRadius: "6px" }}
                                >
                                  Save
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p style={{ marginTop: "15px", color: "var(--text-muted)", fontSize: "13.5px", fontStyle: "italic" }}>
                  No subjects registered for this course.
                </p>
              );
            })()}
          </div>

          {/* Attendance Card */}
          <div className="glass-card attendance-management-card" style={{ marginTop: "25px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2>📅 Attendance Logs</h2>
              <div style={{ display: "flex", gap: "5px" }}>
                <button 
                  type="button"
                  className={`btn-toggle-view ${attendanceView === "calendar" ? "active" : ""}`}
                  onClick={() => setAttendanceView("calendar")}
                >
                  📅 Calendar
                </button>
                <button 
                  type="button"
                  className={`btn-toggle-view ${attendanceView === "list" ? "active" : ""}`}
                  onClick={() => setAttendanceView("list")}
                >
                  📋 List
                </button>
              </div>
            </div>

            <p style={{ marginTop: "15px", fontSize: "14.5px" }}>
              Calculated Rate:{" "}
              <strong style={{ color: calculateAttendancePercentageVal(student.attendance) < 75 ? "#ef4444" : "#10b981" }}>
                {calculateAttendancePercentage(student.attendance)}
              </strong>
            </p>

            {calculateAttendancePercentageVal(student.attendance) < 75 && student.attendance?.length > 0 && (
              <div className="attendance-warning-alert">
                ⚠️ Attendance is below minimum 75% requirement!
              </div>
            )}

            {attendanceView === "calendar" ? (
              <div className="attendance-calendar-grid-wrapper" style={{ marginTop: "15px" }}>
                <div className="calendar-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span style={{ fontSize: "13.5px", fontWeight: "700" }}>
                    {currentMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                  </span>
                  <div style={{ display: "flex", gap: "4px" }}>
                    <button type="button" className="btn-cal-nav" onClick={handlePrevMonth}>&lt;</button>
                    <button type="button" className="btn-cal-nav" onClick={handleNextMonth}>&gt;</button>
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
                    const recordStatus = (student.attendance || []).find(
                      att => getDbDateString(att.date) === dateStr
                    )?.status;
                    const isSelected = selectedCalendarDate === dateStr;
                    return (
                      <div 
                        key={dateStr} 
                        className={`calendar-day ${recordStatus ? recordStatus.toLowerCase() : ""} ${isSelected ? "selected" : ""}`}
                        onClick={() => isFacultyOrAdmin && handleCalendarDayClick(dateStr, recordStatus)}
                        title={`${dateStr}: ${recordStatus || "No log"}`}
                        style={{ 
                          aspectRatio: "1", 
                          cursor: isFacultyOrAdmin ? "pointer" : "default", 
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

                {isFacultyOrAdmin && selectedCalendarDate && (
                  <div className="quick-attendance-action animated-fade" style={{ marginTop: "12px", padding: "12px", border: "1px solid var(--border-color)", borderRadius: "8px", backgroundColor: "rgba(255,255,255,0.02)" }}>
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
                        style={{ flex: 1, backgroundColor: "rgba(16, 185, 129, 0.2)", border: "1px solid #10b981", color: "#6ee7b7", fontSize: "11px", padding: "6px", cursor: "pointer" }}
                      >
                        Present
                      </button>
                      <button 
                        type="button" 
                        className="btn btn-small"
                        onClick={() => handleQuickLogAttendance("Late")}
                        style={{ flex: 1, backgroundColor: "rgba(245, 158, 11, 0.2)", border: "1px solid #f59e0b", color: "#fde047", fontSize: "11px", padding: "6px", cursor: "pointer" }}
                      >
                        Late
                      </button>
                      <button 
                        type="button" 
                        className="btn btn-small"
                        onClick={() => handleQuickLogAttendance("Absent")}
                        style={{ flex: 1, backgroundColor: "rgba(239, 68, 68, 0.2)", border: "1px solid #ef4444", color: "#fca5a5", fontSize: "11px", padding: "6px", cursor: "pointer" }}
                      >
                        Absent
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="attendance-history-badges" style={{ marginTop: "15px", display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {student.attendance && student.attendance.length > 0 ? (
                  student.attendance.slice(-15).reverse().map((att, idx) => {
                    const dateLabel = new Date(att.date).toLocaleDateString(undefined, {month: "short", day: "numeric"});
                    return (
                      <span key={idx} className={`att-badge ${att.status.toLowerCase()}`}>
                        {dateLabel}: {att.status}
                      </span>
                    );
                  })
                ) : (
                  <p className="no-records-label" style={{ color: "var(--text-muted)", fontSize: "13px", fontStyle: "italic" }}>No attendance history logged.</p>
                )}
              </div>
            )}

            {isFacultyOrAdmin && !selectedCalendarDate && (
              <div className="attendance-log-form-box" style={{ marginTop: "20px", paddingTop: "20px", borderTop: "1px solid var(--border-color)" }}>
                <h4>Log Daily Attendance</h4>
                <form onSubmit={handleAddAttendance} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: "10px", alignItems: "flex-end", marginTop: "10px" }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: "11px" }}>Select Date</label>
                    <input 
                      type="date"
                      className="input-control"
                      value={attendanceForm.date}
                      style={{ padding: "8px 12px", fontSize: "13px" }}
                      onChange={e => setAttendanceForm({ ...attendanceForm, date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: "11px" }}>Status</label>
                    <select 
                      className="input-control"
                      value={attendanceForm.status}
                      style={{ padding: "8px 12px", fontSize: "13px" }}
                      onChange={e => setAttendanceForm({ ...attendanceForm, status: e.target.value })}
                    >
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="Late">Late</option>
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ padding: "9px 18px", fontSize: "13px" }}>
                    Log Status
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudentProfile;