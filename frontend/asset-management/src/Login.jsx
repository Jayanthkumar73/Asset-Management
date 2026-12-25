import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, isSessionValid, setSession } from "./lib/api";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (isSessionValid()) {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      setSession(data);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="am-login-page">
      <form className="am-login-card" onSubmit={handleLogin} noValidate={false}>
        <div className="am-login-header">
          <h1 className="am-login-title">Sign in</h1>
          <p className="am-login-subtitle">Asset Management</p>
        </div>

        {error && (
          <div className="am-login-alert" role="alert">
            <span className="am-login-alert-icon" aria-hidden="true">
              !
            </span>
            <span>{error}</span>
          </div>
        )}

        <div className="am-login-field">
          <label htmlFor="login-email" className="am-login-label">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            className="am-login-input"
            placeholder="admin@company.com"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="am-login-field am-login-field--last">
          <label htmlFor="login-password" className="am-login-label">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            className="am-login-input"
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className="am-login-submit"
          disabled={loading}
          aria-busy={loading}
        >
          {loading && <span className="am-spinner" aria-hidden="true" />}
          <span>{loading ? "Signing in..." : "Sign in"}</span>
        </button>
      </form>
    </div>
  );
};

export default LoginPage;
