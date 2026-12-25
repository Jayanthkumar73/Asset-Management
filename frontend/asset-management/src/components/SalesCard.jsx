import React from "react";
import { Link } from "react-router-dom";

const SalesCard = () => (
  <div className="card">
    <div className="icon">
      <i className="fas fa-building"></i>
    </div>
    <h3>Sales</h3>
    <p>We'd love to talk about how we can work together.</p>
    <Link to="/contact-form" className="card-button">
      Contact Sales
    </Link>
  </div>
);

export default SalesCard;
