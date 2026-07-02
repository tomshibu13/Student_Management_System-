import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import "./StudentImport.css";

function StudentImport() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setSuccess("");
      setError("");
      setSummary(null);
    }
  };

  const importStudents = async () => {
    if (!file) {
      setError("Please select an Excel file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    setSuccess("");
    setError("");
    setSummary(null);

    try {
      const res = await api.post("/students/import", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data.success) {
        setSuccess(`File processed successfully. Imported: ${res.data.imported}, Skipped: ${res.data.skipped}`);
        setSummary({
          total: res.data.total,
          imported: res.data.imported,
          skipped: res.data.skipped,
          skippedList: res.data.skippedList || []
        });
      } else {
        setError(res.data.message || "Failed to process import.");
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Error occurred during file upload and processing.");
    } finally {
      setLoading(false);
    }
  };

  const exportStudents = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");
      const res = await api.get("/students/export", {
        responseType: "blob",
      });
      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Students_Export.xlsx");
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      setSuccess("Students database exported successfully.");
    } catch (err) {
      console.error("Export error", err);
      setError("Failed to export students.");
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");
      const res = await api.get("/students/template", {
        responseType: "blob",
      });
      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Student_Import_Template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      setSuccess("Template downloaded successfully.");
    } catch (err) {
      console.error("Template download error", err);
      setError("Failed to download template.");
    } finally {
      setLoading(false);
    }
  };

  const backButtonStyle = {
    background: "transparent",
    border: "1px solid #cbd5e1",
    padding: "8px 16px",
    borderRadius: "6px",
    color: "#64748b",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "500",
    transition: "all 0.2s"
  };

  return (
    <div className="import-container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <button style={backButtonStyle} onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1 style={{ margin: 0, fontSize: "28px" }}>📂 Excel Import / Export</h1>
        <div style={{ width: "70px" }}></div>
      </div>

      <div className="import-card">
        <h2>Student Excel Management</h2>
        <p>
          Upload an Excel (.xlsx/.xls) file to import students, export all student records, or download a template file.
        </p>

        <input
          className="file-input"
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileChange}
          id="student-file-upload"
          style={{ cursor: "pointer" }}
        />

        {file && (
          <div className="file-name">
            Selected File: <strong>{file.name}</strong> ({(file.size / 1024).toFixed(2)} KB)
          </div>
        )}

        {loading && (
          <div className="progress-bar">
            <div className="progress"></div>
          </div>
        )}

        <div className="button-group">
          <button className="import-btn" onClick={importStudents} disabled={loading || !file}>
            📥 Import Excel
          </button>
          <button className="export-btn" onClick={exportStudents} disabled={loading}>
            📤 Export Excel
          </button>
          <button className="template-btn" onClick={downloadTemplate} disabled={loading}>
            📄 Download Template
          </button>
        </div>
      </div>

      {success && <div className="success-message">{success}</div>}
      {error && <div className="error-message">{error}</div>}

      {summary && (
        <div className="summary-card">
          <h3>Import Processing Summary</h3>
          <div className="summary-grid">
            <div className="summary-box">
              <h2>{summary.total}</h2>
              <p>Total Rows Found</p>
            </div>
            <div className="summary-box" style={{ borderBottom: "3px solid #16a34a" }}>
              <h2 style={{ color: "#16a34a" }}>{summary.imported}</h2>
              <p>Successfully Imported</p>
            </div>
            <div className="summary-box" style={{ borderBottom: "3px solid #dc2626" }}>
              <h2 style={{ color: "#dc2626" }}>{summary.skipped}</h2>
              <p>Rows Skipped</p>
            </div>
          </div>

          {summary.skippedList && summary.skippedList.length > 0 && (
            <div style={{ marginTop: "25px" }}>
              <h4 style={{ color: "#dc2626", marginBottom: "10px" }}>Skipped Records Details:</h4>
              <div style={{ maxHeight: "250px", overflowY: "auto", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "14px" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "10px", fontWeight: "600", color: "#475569" }}>Roll Number</th>
                      <th style={{ padding: "10px", fontWeight: "600", color: "#475569" }}>Name</th>
                      <th style={{ padding: "10px", fontWeight: "600", color: "#475569" }}>Reason / Validation Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.skippedList.map((item, idx) => (
                      <tr key={idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "10px", fontFamily: "monospace", color: "#334155" }}>{item.rollNumber}</td>
                        <td style={{ padding: "10px", color: "#334155" }}>{item.name}</td>
                        <td style={{ padding: "10px", color: "#ef4444" }}>{item.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      
    </div>
  );
}

export default StudentImport;