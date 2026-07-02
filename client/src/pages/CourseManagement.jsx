import { useEffect, useState } from "react";
import api from "../api/axios";
import "./CourseManagement.css";

function CourseManagement() {
  const [courses, setCourses] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  const [formData, setFormData] = useState({
    courseCode: "",
    courseName: "",
    credits: "",
    capacity: "",
    department: "",
    status: "Active",
    subjects: ["", "", "", "", ""],
  });

  const fetchCourses = async () => {
    try {
      const res = await api.get("/courses");
      setCourses(res.data.courses);
    } catch (err) {
      console.error(err);
      alert("Failed to load courses");
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubjectChange = (index, value) => {
    const updatedSubjects = [...formData.subjects];
    updatedSubjects[index] = value;
    setFormData({
      ...formData,
      subjects: updatedSubjects,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingId) {
        await api.put(
          `/courses/${editingId}`,
          formData
        );

        alert("Course Updated Successfully");
      } else {
        await api.post(
          "/courses",
          formData
        );

        alert("Course Added Successfully");
      }

      setFormData({
        courseCode: "",
        courseName: "",
        credits: "",
        capacity: "",
        department: "",
        status: "Active",
        subjects: ["", "", "", "", ""],
      });

      setEditingId(null);

      fetchCourses();
    } catch (err) {
      console.error(err);

      alert(
        err.response?.data?.message ||
          "Something went wrong"
      );
    }
  };

  const handleEdit = (course) => {
    setEditingId(course._id);

    const dbSubjects = course.subjects || [];
    const paddedSubjects = [...dbSubjects];
    while (paddedSubjects.length < 5) {
      paddedSubjects.push("");
    }

    setFormData({
      courseCode: course.courseCode,
      courseName: course.courseName,
      credits: course.credits,
      capacity: course.capacity,
      department: course.department,
      status: course.status,
      subjects: paddedSubjects,
    });
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this course?"
    );

    if (!confirmDelete) return;

    try {
      await api.delete(`/courses/${id}`);

      alert("Course Deleted Successfully");

      fetchCourses();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredCourses = courses.filter(
    (course) =>
      course.courseName
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      course.courseCode
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  return (
    <div className="course-container">
      <h1>📚 Course Management</h1>

      <div className="course-top">
        <input
          type="text"
          placeholder="Search Course..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          className="search-box"
        />

        <div className="course-count">
          Total Courses: {courses.length}
        </div>
      </div>

      <form
        className="course-form"
        onSubmit={handleSubmit}
      >
        <input
          type="text"
          name="courseCode"
          placeholder="Course Code"
          value={formData.courseCode}
          onChange={handleChange}
          required
        />

        <input
          type="text"
          name="courseName"
          placeholder="Course Name"
          value={formData.courseName}
          onChange={handleChange}
          required
        />

        <input
          type="number"
          name="credits"
          placeholder="Credits"
          value={formData.credits}
          onChange={handleChange}
          required
        />

        <input
          type="number"
          name="capacity"
          placeholder="Capacity"
          value={formData.capacity}
          onChange={handleChange}
          required
        />

        <input
          type="text"
          name="department"
          placeholder="Department"
          value={formData.department}
          onChange={handleChange}
          required
        />

        <select
          name="status"
          value={formData.status}
          onChange={handleChange}
        >
          <option value="Active">
            Active
          </option>

          <option value="Inactive">
            Inactive
          </option>
        </select>

        <div className="subjects-input-container" style={{ gridColumn: "1 / -1", marginTop: "15px", display: "flex", flexDirection: "column", gap: "10px", textAlign: "left" }}>
          <label style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-light)" }}>Course Subjects (5 Required)</label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "10px" }}>
            {[0, 1, 2, 3, 4].map((index) => (
              <input
                key={index}
                type="text"
                placeholder={`Subject ${index + 1}`}
                value={formData.subjects?.[index] || ""}
                onChange={(e) => handleSubjectChange(index, e.target.value)}
                required
                style={{ padding: "10px", borderRadius: "6px", border: "1px solid var(--border-color)", background: "rgba(0,0,0,0.2)", color: "white" }}
              />
            ))}
          </div>
        </div>

        <button type="submit">
          {editingId
            ? "Update Course"
            : "Add Course"}
        </button>
      </form>

      <div className="course-table-wrapper">
        <table className="course-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Subjects</th>
              <th>Credits</th>
              <th>Capacity</th>
              <th>Department</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredCourses.length >
            0 ? (
              filteredCourses.map(
                (course) => (
                  <tr
                    key={course._id}
                  >
                    <td>
                      {
                        course.courseCode
                      }
                    </td>

                    <td>
                      {
                        course.courseName
                      }
                    </td>

                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", maxWidth: "250px" }}>
                        {(course.subjects || []).map((sub, sIdx) => (
                          <span key={sIdx} style={{ fontSize: "10.5px", backgroundColor: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.25)", padding: "2px 6px", borderRadius: "4px", color: "#93c5fd", whiteSpace: "nowrap" }}>
                            {sub}
                          </span>
                        ))}
                        {(!course.subjects || course.subjects.length === 0) && (
                          <span style={{ fontSize: "11px", fontStyle: "italic", color: "var(--text-muted)" }}>No subjects configured</span>
                        )}
                      </div>
                    </td>

                    <td>
                      {course.credits}
                    </td>

                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <span style={{ fontWeight: "600" }}>{course.enrolledCount || 0} / {course.capacity}</span>
                        <div style={{ width: "100%", minWidth: "80px", height: "6px", backgroundColor: "#e2e8f0", borderRadius: "3px", overflow: "hidden" }}>
                          <div style={{ 
                            width: `${Math.min(Math.round(((course.enrolledCount || 0) / course.capacity) * 100), 100)}%`, 
                            height: "100%", 
                            backgroundColor: ((course.enrolledCount || 0) / course.capacity) >= 0.9 ? "#ef4444" : ((course.enrolledCount || 0) / course.capacity) >= 0.75 ? "#f59e0b" : "#10b981",
                            borderRadius: "3px" 
                          }}></div>
                        </div>
                      </div>
                    </td>

                    <td>
                      {
                        course.department
                      }
                    </td>

                    <td>
                      {
                        course.status
                      }
                    </td>

                    <td>
                      <button
                        className="edit-btn"
                        onClick={() =>
                          handleEdit(
                            course
                          )
                        }
                      >
                        Edit
                      </button>

                      <button
                        className="delete-btn"
                        onClick={() =>
                          handleDelete(
                            course._id
                          )
                        }
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              )
            ) : (
              <tr>
                <td
                  colSpan="8"
                  style={{
                    textAlign:
                      "center",
                    padding:
                      "20px",
                  }}
                >
                  No Courses Found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CourseManagement;
