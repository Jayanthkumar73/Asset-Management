import React, { useState, useEffect } from "react";
import "./Warehouse.css";
import { apiFetch } from "../lib/api";

const formatDate = (value, fallback = "N/A") => {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toLocaleDateString();
};

const Warehouse = () => {
  const [warehouseItems, setWarehouseItems] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const itemsPerPage = 5;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    apiFetch("/warehouse", { signal: controller.signal })
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error("Invalid warehouse data received from server");
        }
        setWarehouseItems(data);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Error fetching warehouse items");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  // Pagination Logic
  const totalPages = Math.ceil(warehouseItems.length / itemsPerPage);
  const currentItems = warehouseItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  return (
    <div className="warehouse-container">
      <h2>Warehouse Items</h2>
      {loading && <p>Loading warehouse items...</p>}
      {error && (
        <p role="alert" style={{ color: "#e53935" }}>
          {error}
        </p>
      )}
      {!loading && !error && (
        <>
          <table className="warehouse-table">
            <thead>
              <tr>
                <th>Asset Type</th>
                <th>Asset Name</th>
                <th>Dealer</th>
                <th>Warranty Date</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan={4}>No warehouse items found.</td>
                </tr>
              ) : (
                currentItems.map((item) => (
                  <tr key={item._id || item.assetModelId}>
                    <td>{item.assetType}</td>
                    <td>{item.assetName}</td>
                    <td>{item.dealer}</td>
                    <td>{formatDate(item.warrantyDate, "N/A")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {/* Pagination Controls */}
          <div className="pagination-controls">
            <button onClick={handlePrevPage} disabled={currentPage <= 1}>
              ❮
            </button>
            {[...Array(totalPages)].map((_, index) => (
              <button
                key={index + 1}
                onClick={() => setCurrentPage(index + 1)}
                className={currentPage === index + 1 ? "active" : ""}
              >
                {index + 1}
              </button>
            ))}
            <button
              onClick={handleNextPage}
              disabled={currentPage >= totalPages}
            >
              ❯
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Warehouse;
