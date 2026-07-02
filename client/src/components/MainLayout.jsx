import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./MainLayout.css";

export default function MainLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const role = localStorage.getItem("role");
  const userName = localStorage.getItem("userName") || "Portal User";

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const [layout, setLayout] = useState(localStorage.getItem("layout") || "expanded");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleLayoutChange = () => {
      setLayout(localStorage.getItem("layout") || "expanded");
    };
    window.addEventListener("layoutChange", handleLayoutChange);
    return () => {
      window.removeEventListener("layoutChange", handleLayoutChange);
    };
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  const getActiveTab = () => {
    const params = new URLSearchParams(location.search);
    return params.get("tab") || "overview";
  };

  const activeTab = getActiveTab();
  const currentPath = location.pathname;

  const superadminMenu = [
    { label: "🏠 Dashboard Overview", path: "/", tab: "overview" },
    { label: "🎓 Students Directory", path: "/students" },
    { label: "📚 Courses List", path: "/courses" },
    { label: "👨‍🏫 Teacher Management", path: "/teachers" },
    { label: "🛡️ Admin Accounts", path: "/", tab: "admins" },
    { label: "⚙️ Preferences", path: "/", tab: "settings" }
  ];

  const adminMenu = [
    { label: "🏠 Dashboard Overview", path: "/admin", tab: "overview" },
    { label: "🎓 Students Directory", path: "/students" },
    { label: "📚 Courses List", path: "/courses" },
    { label: "👨‍🏫 Teacher Directory", path: "/teachers" },
    { label: "📢 System Broadcasts", path: "/admin", tab: "broadcast" },
    { label: "📜 Audit Event Logs", path: "/admin", tab: "activity-logs" },
    { label: "⚙️ Preferences", path: "/admin", tab: "settings" }
  ];

  const teacherMenu = [
    { label: "🏠 Dashboard Overview", path: "/teacher", tab: "overview" },
    { label: "🎓 Student Directory", path: "/students" },
    { label: "📝 Enroll Student", path: "/teacher", tab: "add-student" },
    { label: "📊 Gradebook & Attendance", path: "/teacher", tab: "grading" },
    { label: "📢 Compose Announcement", path: "/teacher", tab: "broadcast" },
    { label: "📁 Excel Imports", path: "/student-import" },
    { label: "⚙️ Preferences", path: "/teacher", tab: "settings" }
  ];

  const studentMenu = [
    { label: "🏠 Dashboard Overview", path: "/student", tab: "overview" },
    { label: "📊 Grades & Transcripts", path: "/student", tab: "academics" },
    { label: "📝 Attendance Calendar", path: "/student", tab: "attendance" },
    { label: "📁 Document Center", path: "/student", tab: "documents" },
    { label: "⚙️ Preferences", path: "/student", tab: "settings" }
  ];

  const getMenu = () => {
    switch (role) {
      case "superadmin": return superadminMenu;
      case "admin": return adminMenu;
      case "teacher": return teacherMenu;
      case "student": return studentMenu;
      default: return [];
    }
  };

  const handleMenuClick = (item) => {
    setIsMobileMenuOpen(false);
    if (item.tab) {
      navigate(`${item.path}?tab=${item.tab}`);
    } else {
      navigate(item.path);
    }
  };

  const isItemActive = (item) => {
    if (item.path !== currentPath) {
      return false;
    }
    if (item.tab) {
      return activeTab === item.tab;
    }
    const params = new URLSearchParams(location.search);
    return !params.get("tab");
  };

  const roleTitles = {
    superadmin: "👑 Super Admin",
    admin: "🛡️ Admin Panel",
    teacher: "👨‍🏫 Faculty Portal",
    student: "🎓 Student Hub"
  };

  const collapsedRoleTitles = {
    superadmin: "👑",
    admin: "🛡️",
    teacher: "👨‍🏫",
    student: "🎓"
  };

  const getIconAndText = (label) => {
    const spaceIndex = label.indexOf(" ");
    if (spaceIndex !== -1) {
      return {
        icon: label.substring(0, spaceIndex),
        text: label.substring(spaceIndex + 1)
      };
    }
    return { icon: "🔹", text: label };
  };

  const menuItems = getMenu();

  return (
    <div className={`portal-layout ${layout === "collapsed" ? "collapsed" : ""} ${isMobileMenuOpen ? "mobile-menu-open" : ""}`}>
      {/* Mobile Sticky Header */}
      <div className="portal-mobile-header">
        <span className="mobile-brand-title">{roleTitles[role] || "Academic Portal"}</span>
        <button className="mobile-menu-btn" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? "✕" : "☰"}
        </button>
      </div>

      {/* Backdrop for Mobile Sidebar Drawer */}
      {isMobileMenuOpen && (
        <div className="mobile-backdrop" onClick={() => setIsMobileMenuOpen(false)}></div>
      )}

      {/* Sidebar */}
      <div className={`portal-sidebar ${isMobileMenuOpen ? "mobile-active" : ""}`}>
        <div className="sidebar-brand">
          <h2>{layout === "collapsed" ? collapsedRoleTitles[role] : (roleTitles[role] || "Dashboard")}</h2>
          {layout !== "collapsed" && <p>Academic Portal</p>}
        </div>

        <ul className="sidebar-nav">
          {menuItems.map((item, idx) => {
            const active = isItemActive(item);
            const { icon, text } = getIconAndText(item.label);
            return (
              <li 
                key={idx} 
                className={active ? "active" : ""} 
                onClick={() => handleMenuClick(item)}
                title={layout === "collapsed" ? text : ""}
                style={{ display: "flex", alignItems: "center" }}
              >
                <span className="nav-icon">{icon}</span>
                {layout !== "collapsed" && <span className="nav-text" style={{ marginLeft: "10px" }}>{text}</span>}
              </li>
            );
          })}
        </ul>

        <button className="btn-logout" onClick={logout}>
          {layout === "collapsed" ? "🚪" : "Logout"}
        </button>
      </div>

      {/* Main Content Area */}
      <div className="portal-content">
        {children}
      </div>
    </div>
  );
}
