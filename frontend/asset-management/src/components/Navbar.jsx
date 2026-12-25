import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { apiFetch, clearSession } from '../lib/api';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore errors so logout always succeeds locally
    } finally {
      clearSession();
      navigate("/login", { replace: true });
    }
  };

  const navLinkClass = ({ isActive }) =>
    `nav-link am-nav-link${isActive ? ' active' : ''}`;

  return (
    <nav className="navbar navbar-expand-md navbar-dark am-navbar" aria-label="Main navigation">
      <div className="container-fluid am-navbar-inner">
        <Link className="navbar-brand am-navbar-brand" to="/">
          <span className="am-brand-text">Asset Management</span>
        </Link>

        <button
          className="navbar-toggler am-navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarCollapse"
          aria-controls="navbarCollapse"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarCollapse">
          <ul className="navbar-nav me-auto mb-2 mb-md-0 am-nav-list">
            <li className="nav-item">
              <NavLink to="/" end className={navLinkClass}>
                Dashboard
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/assets" className={navLinkClass}>
                Assets
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/dealers" className={navLinkClass}>
                Dealers
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/maintainence" className={navLinkClass}>
                Maintenance
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/transactions" className={navLinkClass}>
                Transactions
              </NavLink>
            </li>
          </ul>

          <ul className="navbar-nav align-items-md-center am-nav-utility">
            <li className="nav-item">
              <NavLink to="/contact" className={navLinkClass}>
                Contact
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/aboutus" className={navLinkClass}>
                About
              </NavLink>
            </li>
            <li className="nav-item am-nav-divider" aria-hidden="true" />
            <li className="nav-item d-flex align-items-center">
              <button
                type="button"
                className="am-logout-btn"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? 'Logging out...' : 'Logout'}
              </button>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
