import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await api.post("/auth/login", {
        email,
        password,
      });

      localStorage.setItem(
        "token",
        res.data.token
      );

      localStorage.setItem(
        "userName",
        res.data.user.name
      );

      localStorage.setItem(
        "role",
        res.data.user.role
      );

      if (
        res.data.user
          .mustChangePassword
      ) {
        navigate(
          "/change-password"
        );
        return;
      }

      if (
        res.data.user.role ===
        "superadmin"
      ) {
        navigate("/superadmin");
      } else if (
        res.data.user.role ===
        "admin"
      ) {
        navigate("/admin");
      } else if (
        res.data.user.role ===
        "teacher"
      ) {
        navigate("/teacher");
      } else {
        navigate("/student");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password");
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Welcome Back</h1>
        <p>Role Based Login Portal</p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Sign In</button>
        </form>

        {/* <div className="auth-link">
          Don't have an account? <Link to="/register">Register</Link>
        </div> */}
      </div>
    </div>
  );
}

export default Login;
