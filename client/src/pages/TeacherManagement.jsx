import { useEffect, useState } from "react";
import api from "../api/axios";

function TeacherManagement() {
  const [teachers, setTeachers] = useState([]);
  const [tempPassword, setTempPassword] = useState("");
  const [allCourses, setAllCourses] = useState([]);
  const [formData, setFormData] = useState({
    teacherId: "",
    name: "",
    email: "",
    phone: "",
    department: "",
    designation: "",
    status: "Active",
    courses: []
  });

  const [editingId, setEditingId] = useState(null);

  const fetchTeachers = async () => {
    try {
      const res = await api.get("/teachers");
      setTeachers(res.data.teachers || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await api.get("/courses");
      setAllCourses(res.data.courses || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTeachers();
    fetchCourses();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setTempPassword("");
      if (editingId) {
        await api.put(`/teachers/${editingId}`, formData);
        alert("Teacher updated successfully");
      } else {
        const res = await api.post("/teachers", formData);
        if (res.data.success && res.data.defaultPassword) {
          setTempPassword(res.data.defaultPassword);
          alert(`Teacher enrolled! Unique Temp Password is: ${res.data.defaultPassword}`);
        } else {
          alert("Teacher enrolled successfully");
        }
      }

      setFormData({
        teacherId: "",
        name: "",
        email: "",
        phone: "",
        department: "",
        designation: "",
        status: "Active",
        courses: []
      });

      setEditingId(null);
      fetchTeachers();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Operation failed");
    }
  };

  const handleEdit = (teacher) => {
    setEditingId(teacher._id);
    setFormData({
      teacherId: teacher.teacherId || "",
      name: teacher.name || "",
      email: teacher.email || "",
      phone: teacher.phone || "",
      department: teacher.department || "",
      designation: teacher.designation || "",
      status: teacher.status || "Active",
      courses: (teacher.courses || []).map(c => typeof c === 'object' && c !== null ? c._id : c)
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this teacher?")) return;
    try {
      await api.delete(`/teachers/${id}`);
      fetchTeachers();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="main-content">
      <div className="glass-card animated-fade" style={{ marginBottom: "30px" }}>
        <h1 className="gradient-heading" style={{ marginBottom: "10px" }}>
          👨‍🏫 Teacher Management
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
          Register and configure teacher accounts. Unique password will be generated automatically.
        </p>
      </div>

      <div className="glass-card animated-fade" style={{ marginBottom: "30px" }}>
        <h2>{editingId ? "Update Faculty Record" : "Enroll New Teacher"}</h2>
        
        {tempPassword && (
          <div className="alert alert-success" style={{ marginTop: "15px", marginBottom: "20px" }}>
            <span>🔑 <strong>Temporary Unique Password:</strong> <code>{tempPassword}</code> (Copy this code for the faculty member)</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ marginTop: "20px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
            <div className="form-group">
              <label>Teacher ID</label>
              <input
                name="teacherId"
                disabled
                placeholder={editingId ? "" : "Auto-generated"}
                value={formData.teacherId}
                className="input-control"
                style={{ opacity: 0.7, cursor: "not-allowed" }}
              />
            </div>

            <div className="form-group">
              <label>Full Name</label>
              <input
                name="name"
                required
                placeholder="Enter name"
                value={formData.name}
                onChange={handleChange}
                className="input-control"
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input
                name="email"
                type="email"
                required
                placeholder="email@school.edu"
                value={formData.email}
                onChange={handleChange}
                className="input-control"
              />
            </div>

            <div className="form-group">
              <label>Phone Number</label>
              <input
                name="phone"
                placeholder="e.g. 555-0182"
                value={formData.phone}
                onChange={handleChange}
                className="input-control"
              />
            </div>

            <div className="form-group">
              <label>Department</label>
              <input
                name="department"
                placeholder="e.g. Science"
                value={formData.department}
                onChange={handleChange}
                className="input-control"
              />
            </div>

            <div className="form-group">
              <label>Designation</label>
              <input
                name="designation"
                placeholder="e.g. Professor, Assistant Professor"
                value={formData.designation}
                onChange={handleChange}
                className="input-control"
              />
            </div>

            <div className="form-group">
              <label>Account Status</label>
              <select
                name="status"
                value={formData.status || "Active"}
                onChange={handleChange}
                className="input-control"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="form-group" style={{ gridColumn: "span 2" }}>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "600" }}>Assigned Courses</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "10px", background: "rgba(0,0,0,0.2)", padding: "15px", borderRadius: "8px", border: "1px solid var(--border-color)" }}>
                {allCourses.map(course => {
                  const isChecked = (formData.courses || []).includes(course._id);
                  return (
                    <label key={course._id} style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "13.5px" }}>
                      <input 
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setFormData(prev => {
                            const updatedCourses = checked 
                              ? [...(prev.courses || []), course._id]
                              : (prev.courses || []).filter(id => id !== course._id);
                            return { ...prev, courses: updatedCourses };
                          });
                        }}
                      />
                      {course.courseCode} - {course.courseName}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button type="submit" className="btn btn-primary">
              {editingId ? "Update Faculty Member" : "Register Faculty Member"}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setEditingId(null);
                  setFormData({
                    teacherId: "",
                    name: "",
                    email: "",
                    phone: "",
                    department: "",
                    designation: "",
                    status: "Active",
                    courses: []
                  });
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="glass-card animated-fade">
        <h2>Faculty Directory</h2>
        <div className="table-container" style={{ marginTop: "20px" }}>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Department</th>
                <th>Assigned Courses</th>
                <th>Designation</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {teachers.length > 0 ? (
                teachers.map((teacher) => (
                  <tr key={teacher._id}>
                    <td><code>{teacher.teacherId}</code></td>
                    <td><strong>{teacher.name}</strong></td>
                    <td>{teacher.email}</td>
                    <td>{teacher.phone || "N/A"}</td>
                    <td>{teacher.department || "General"}</td>
                    <td>
                      {(teacher.courses || []).map(c => c.courseCode).join(", ") || "None"}
                    </td>
                    <td>{teacher.designation || "Lecturer"}</td>
                    <td>
                      <span className={`status-badge ${(teacher.status || "Active").toLowerCase()}`} style={{
                        padding: "4px 8px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: "600",
                        background: (teacher.status || "Active") === "Active" ? "rgba(16, 185, 129, 0.15)" : "rgba(239, 68, 68, 0.15)",
                        color: (teacher.status || "Active") === "Active" ? "#10b981" : "#ef4444"
                      }}>
                        {teacher.status || "Active"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn-small edit"
                        onClick={() => handleEdit(teacher)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn-small delete"
                        onClick={() => handleDelete(teacher._id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", color: "var(--text-muted)" }}>
                    No teachers registered.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default TeacherManagement;