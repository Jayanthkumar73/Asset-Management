import React, { useState, useEffect, useRef } from "react";
import "./Upcoming.css";
import { apiFetch } from "../lib/api";

const formatDate = (value, fallback = "N/A") => {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toLocaleDateString();
};

const UpcomingAssets = () => {
  const [showForm, setShowForm] = useState(false);
  const [showAssets, setShowAssets] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [movingId, setMovingId] = useState(null);
  const [formData, setFormData] = useState({
    assetType: "",
    assetName: "",
    assetModelId: "",
    dealer: "",
    warrantyDate: "",
  });
  const [upcomingAssets, setUpcomingAssets] = useState([]);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const fetchAssets = async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError("");
    try {
      const data = await apiFetch("/upcomingassets", {
        signal: controller.signal,
      });
      if (!Array.isArray(data)) {
        throw new Error("Invalid upcoming assets data received from server");
      }
      setUpcomingAssets(data);
      setShowAssets(true);
      setShowForm(false);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Failed to fetch upcoming assets");
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/upcomingassets", {
        method: "POST",
        body: JSON.stringify(formData),
      });
      setFormData({
        assetType: "",
        assetName: "",
        assetModelId: "",
        dealer: "",
        warrantyDate: "",
      });
      setShowForm(false);
      await fetchAssets();
    } catch (err) {
      setError(err.message || "Failed to add asset");
    }
  };

  const handleMoveToWarehouse = async (asset) => {
    if (!asset || !asset._id) {
      setError("Cannot move asset: missing asset ID.");
      return;
    }
    if (movingId) return;

    setMovingId(asset._id);
    setError("");
    try {
      await apiFetch("/warehouse", {
        method: "POST",
        body: JSON.stringify(asset),
      });
      setUpcomingAssets((prev) =>
        prev.filter((item) => item._id !== asset._id)
      );
    } catch (err) {
      setError(err.message || "Failed to move asset to warehouse");
    } finally {
      setMovingId(null);
    }
  };

  return (
    <div className="upcoming-assets">
      <h2>Upcoming Assets</h2>
      <div className="buttons">
        <button
          onClick={() => {
            setShowForm(true);
            setShowAssets(false);
            setError("");
          }}
        >
          Add
        </button>
        <button onClick={fetchAssets} disabled={loading}>
          Display
        </button>
      </div>

      {error && (
        <p role="alert" style={{ color: "#e53935", marginBottom: "12px" }}>
          {error}
        </p>
      )}

      {loading && <p>Loading upcoming assets...</p>}

      {showForm && (
        <form className="asset-form" onSubmit={handleSubmit}>
          <h3>Add New Asset</h3>
          <label>
            Asset Type:{" "}
            <input
              type="text"
              name="assetType"
              value={formData.assetType}
              onChange={handleInputChange}
              required
            />
          </label>
          <label>
            Asset Name:{" "}
            <input
              type="text"
              name="assetName"
              value={formData.assetName}
              onChange={handleInputChange}
              required
            />
          </label>
          <label>
            Asset Model ID:{" "}
            <input
              type="text"
              name="assetModelId"
              value={formData.assetModelId}
              onChange={handleInputChange}
              required
            />
          </label>
          <label>
            Dealer:{" "}
            <input
              type="text"
              name="dealer"
              value={formData.dealer}
              onChange={handleInputChange}
              required
            />
          </label>
          <label>
            Warranty Date:{" "}
            <input
              type="date"
              name="warrantyDate"
              value={formData.warrantyDate}
              onChange={handleInputChange}
              required
            />
          </label>
          <button type="submit">Add Asset</button>
          <button type="button" onClick={() => setShowForm(false)}>
            Cancel
          </button>
        </form>
      )}

      {showAssets && !loading && upcomingAssets.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Asset Type</th>
              <th>Asset Name</th>
              <th>Model ID</th>
              <th>Dealer</th>
              <th>Warranty Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {upcomingAssets.map((asset) => (
              <tr key={asset._id || asset.assetModelId}>
                <td>{asset.assetType}</td>
                <td>{asset.assetName}</td>
                <td>{asset.assetModelId}</td>
                <td>{asset.dealer}</td>
                <td>{formatDate(asset.warrantyDate, "N/A")}</td>
                <td>
                  <button
                    onClick={() => handleMoveToWarehouse(asset)}
                    disabled={movingId === asset._id}
                  >
                    {movingId === asset._id ? "Moving..." : "Move to Warehouse"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showAssets && !loading && upcomingAssets.length === 0 && (
        <p>No assets found.</p>
      )}
    </div>
  );
};

export default UpcomingAssets;
