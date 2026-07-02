import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import StudentList from "./pages/StudentList";
import StudentProfile from "./pages/StudentProfile";
import CourseManagement from "./pages/CourseManagement";
import AdminDashboard from "./pages/AdminDashboard";
import TeacherManagement from "./pages/TeacherManagement";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import StudentImport from "./pages/StudentImport";

import ProtectedRoute from "./components/ProtectedRoute";
import MainLayout from "./components/MainLayout";

function PublicRoute({ children }) {
  const token = localStorage.getItem("token");

  return !token ? children : <Navigate to="/" replace />;
}

function DashboardRouter() {
  const role = localStorage.getItem("role");
  const location = useLocation();

  if (role === "superadmin") {
    return <Dashboard />;
  } else if (role === "admin") {
    return <Navigate to={`/admin${location.search}`} replace />;
  } else if (role === "teacher") {
    return <Navigate to={`/teacher${location.search}`} replace />;
  } else if (role === "student") {
    return <Navigate to={`/student${location.search}`} replace />;
  } else {
    localStorage.clear();
    return <Navigate to="/login" replace />;
  }
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />


        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout>
                <DashboardRouter />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/students"
          element={
            <ProtectedRoute>
              <MainLayout>
                <StudentList />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/students/:id"
          element={
            <ProtectedRoute>
              <MainLayout>
                <StudentProfile />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/courses"
          element={
            <ProtectedRoute>
              <MainLayout>
                <CourseManagement />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <MainLayout>
                <AdminDashboard />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teachers"
          element={
            <ProtectedRoute>
              <MainLayout>
                <TeacherManagement />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher"
          element={
            <ProtectedRoute>
              <MainLayout>
                <TeacherDashboard />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student"
          element={
            <ProtectedRoute>
              <MainLayout>
                <StudentDashboard />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student-import"
          element={
            <ProtectedRoute>
              <MainLayout>
                <StudentImport />
              </MainLayout>
            </ProtectedRoute>
          }
        />


        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
