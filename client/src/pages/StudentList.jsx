import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import "./StudentList.css";

function StudentList() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    course: "",
    rollNumber: "",
    age: "",
    email: "",
    phone: "",
    department: "",
    cgpa: "",
    status: "Active",
  });

  const [editingId, setEditingId] = useState(null);

  // Fetch Students
  const fetchStudents = async () => {
    try {
      const res = await api.get(
        `/students?search=${search}`
      );

      setStudents(res.data.students);
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch Courses
  const fetchCourses = async () => {
    try {
      const res = await api.get("/courses");

      setCourses(res.data.courses);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchCourses();
  }, [search]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingId) {
        await api.put(
          `/students/${editingId}`,
          formData
        );

        alert("Student Updated Successfully");
      } else {
        await api.post(
          "/students",
          formData
        );

        alert("Student Added Successfully");
      }

      setFormData({
        name: "",
        course: "",
        rollNumber: "",
        age: "",
        email: "",
        phone: "",
        department: "",
        cgpa: "",
        status: "Active",
      });

      setEditingId(null);

      fetchStudents();
    } catch (err) {
      console.error(err);
      alert(
        err.response?.data?.message ||
          "Something went wrong"
      );
    }
  };

  const handleEdit = (student) => {
    setEditingId(student._id);

    setFormData({
      name: student.name,
      course: student.course?._id || "",
      rollNumber: student.rollNumber,
      age: student.age,
      email: student.email || "",
      phone: student.phone || "",
      department: student.department || "",
      cgpa: student.cgpa !== undefined ? student.cgpa : "",
      status: student.status || "Active",
    });
  };

  const handleDelete = async (id) => {
    const confirmDelete =
      window.confirm(
        "Are you sure you want to delete this student?"
      );

    if (!confirmDelete) return;

    try {
      await api.delete(
        `/students/${id}`
      );

      alert(
        "Student Deleted Successfully"
      );

      fetchStudents();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="student-container">
      <div className="student-header">
        <h1>
          🎓 Student Management
        </h1>

        <input
          type="text"
          placeholder="Search Student..."
          className="search-box"
          value={search}
          onChange={(e) =>
            setSearch(
              e.target.value
            )
          }
        />
      </div>

      <form
        className="student-form"
        onSubmit={handleSubmit}
      >
        <input
          type="text"
          name="name"
          placeholder="Student Name"
          value={formData.name}
          onChange={handleChange}
          required
        />

        <select
          name="course"
          value={formData.course}
          onChange={handleChange}
          required
        >
          <option value="">
            Select Course
          </option>

          {courses.map(
            (course) => (
              <option
                key={course._id}
                value={
                  course._id
                }
              >
                {
                  course.courseCode
                }{" "}
                -
                {
                  course.courseName
                }
              </option>
            )
          )}
        </select>

        <input
          type="text"
          name="rollNumber"
          placeholder="Roll Number"
          value={
            formData.rollNumber
          }
          onChange={handleChange}
          required
        />

        <input
          type="number"
          name="age"
          placeholder="Age"
          value={formData.age}
          onChange={handleChange}
        />

        <input
          type="email"
          name="email"
          placeholder="Email"
          value={formData.email}
          onChange={handleChange}
        />

        <input
          type="text"
          name="phone"
          placeholder="Phone Number"
          value={formData.phone}
          onChange={handleChange}
        />

        <input
          type="text"
          name="department"
          placeholder="Department"
          value={formData.department}
          onChange={handleChange}
        />

        <input
          type="number"
          name="cgpa"
          placeholder="CGPA (0.00 - 10.00)"
          step="0.01"
          min="0"
          max="10"
          value={formData.cgpa}
          onChange={handleChange}
        />

        <select
          name="status"
          value={
            formData.status || "Active"
          }
          onChange={handleChange}
        >
          <option value="Active">
            Account: Active
          </option>

          <option value="Inactive">
            Account: Inactive
          </option>
        </select>

        <button
          type="submit"
          className="submit-btn"
        >
          {editingId
            ? "Update Student"
            : "Add Student"}
        </button>
      </form>

      <div className="student-table-container">
        <table className="student-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Course</th>
              <th>Roll No</th>
              <th>Age</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Department</th>
              <th>CGPA</th>
              <th>Account Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {students.length > 0 ? (
              students.map(
                (student) => (
                  <tr
                    key={
                      student._id
                    }
                  >
                    <td>
                      {
                        student.name
                      }
                    </td>

                    <td>
                      {student
                        .course
                        ?.courseName ||
                        "No Course"}
                    </td>

                    <td>
                      {
                        student.rollNumber
                      }
                    </td>

                    <td>
                      {student.age}
                    </td>

                    <td>
                      {
                        student.email
                      }
                    </td>
                    <td>
                      {
                        student.phone
                      }
                    </td>

                    <td>
                      {
                        student.department
                      }
                    </td>

                    <td>
                      {student.cgpa !== undefined ? Number(student.cgpa).toFixed(2) : "0.00"}
                    </td>

                    <td>
                      <span className={`status-badge ${(student.status || "Active").toLowerCase()}`} style={{
                        padding: "4px 8px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: "600",
                        background: (student.status || "Active") === "Active" ? "rgba(16, 185, 129, 0.15)" : "rgba(239, 68, 68, 0.15)",
                        color: (student.status || "Active") === "Active" ? "#10b981" : "#ef4444"
                      }}>
                        {student.status || "Active"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="view-btn"
                        onClick={() =>
                          navigate(
                            `/students/${student._id}`
                          )
                        }
                      >
                        View
                      </button>

                      <button
                        className="edit-btn"
                        onClick={() =>
                          handleEdit(
                            student
                          )
                        }
                      >
                        Edit
                      </button>

                      <button
                        className="delete-btn"
                        onClick={() =>
                          handleDelete(
                            student._id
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
                  colSpan="10"
                  className="no-data"
                >
                  No Students Found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default StudentList;
