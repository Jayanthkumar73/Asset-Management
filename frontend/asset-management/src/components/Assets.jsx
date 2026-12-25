import React, { useState, useEffect, useCallback } from "react";
import { apiFetch } from "../lib/api";
import "./Assets.css";

const INITIAL_ASSET_STATE = {
  assetType: "",
  assetName: "",
  assetModelId: "",
  repairThreshold: "",
  dealer: "",
  quantity: "",
  issueDate: "",
  warrantyDate: "",
  costPerUnit: "",
};

const formatDate = (value) => {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleDateString();
};

const Assets = () => {
  const [view, setView] = useState("add");
  const [addedAssets, setAddedAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [formSuccess, setFormSuccess] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newAsset, setNewAsset] = useState(INITIAL_ASSET_STATE);

  const fetchAddedAssets = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch("/api/assets", signal ? { signal } : {});
      if (!Array.isArray(data)) {
        throw new Error("Unexpected response format from server.");
      }
      setAddedAssets(data);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Failed to fetch assets.");
      setAddedAssets([]);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchAddedAssets(controller.signal);
    return () => controller.abort();
  }, [fetchAddedAssets]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewAsset((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddAsset = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    setFormSuccess(null);

    const isFormValid = Object.values(newAsset).every(
      (value) => String(value).trim() !== ""
    );
    if (!isFormValid) {
      setFormError("Please fill out all fields.");
      return;
    }

    const numericFields = ["repairThreshold", "quantity", "costPerUnit"];
    for (const field of numericFields) {
      const num = Number(newAsset[field]);
      if (!Number.isFinite(num) || num < 0) {
        setFormError(`Please enter a valid non-negative number for ${field}.`);
        return;
      }
    }

    const payload = {
      ...newAsset,
      assetType: newAsset.assetType.trim(),
      assetName: newAsset.assetName.trim(),
      assetModelId: newAsset.assetModelId.trim(),
      dealer: newAsset.dealer.trim(),
      repairThreshold: Number(newAsset.repairThreshold),
      quantity: Number(newAsset.quantity),
      costPerUnit: Number(newAsset.costPerUnit),
    };

    setIsSubmitting(true);
    try {
      await apiFetch("/api/assets/add", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await fetchAddedAssets();
      setNewAsset(INITIAL_ASSET_STATE);
      setFormSuccess("Asset added successfully!");
    } catch (err) {
      setFormError(err.message || "Failed to add asset. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="asset-management-container">
      {/* Sidebar */}
      <div className="sidebar">
        <button
          className={view === "add" ? "active" : ""}
          onClick={() => setView("add")}
        >
          Add Asset
        </button>
        <button
          className={view === "display" ? "active" : ""}
          onClick={() => {
            setView("display");
            fetchAddedAssets();
          }}
        >
          Display Assets
        </button>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {view === "add" && (
          <div className="add-asset-form">
            <h2>Add New Asset</h2>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            {formSuccess && <p className="form-success" role="status">{formSuccess}</p>}
            <form onSubmit={handleAddAsset}>
              <label>
                Asset Type:
                <input
                  type="text"
                  name="assetType"
                  value={newAsset.assetType}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Asset Name:
                <input
                  type="text"
                  name="assetName"
                  value={newAsset.assetName}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Asset Model ID:
                <input
                  type="text"
                  name="assetModelId"
                  value={newAsset.assetModelId}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Repair Threshold:
                <input
                  type="number"
                  name="repairThreshold"
                  min="0"
                  value={newAsset.repairThreshold}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Dealer:
                <input
                  type="text"
                  name="dealer"
                  value={newAsset.dealer}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Quantity:
                <input
                  type="number"
                  name="quantity"
                  min="0"
                  value={newAsset.quantity}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Issue Date:
                <input
                  type="date"
                  name="issueDate"
                  value={newAsset.issueDate}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Warranty Date:
                <input
                  type="date"
                  name="warrantyDate"
                  value={newAsset.warrantyDate}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Cost per Unit:
                <input
                  type="number"
                  name="costPerUnit"
                  min="0"
                  step="any"
                  value={newAsset.costPerUnit}
                  onChange={handleInputChange}
                  required
                />
              </label>

              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Adding..." : "Add Asset"}
              </button>
            </form>
          </div>
        )}

        {view === "display" && (
          <div className="display-assets">
            <h2>Added Assets: {addedAssets.length}</h2>
            {loading ? (
              <p>Loading assets...</p>
            ) : error ? (
              <p className="form-error" role="alert">{error}</p>
            ) : addedAssets.length === 0 ? (
              <p>No assets found. Add some assets first.</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Asset Type</th>
                      <th>Asset Name</th>
                      <th>Model ID</th>
                      <th>Repair Threshold</th>
                      <th>Dealer</th>
                      <th>Quantity</th>
                      <th>Issue Date</th>
                      <th>Warranty Date</th>
                      <th>Cost Per Unit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {addedAssets.map((asset) => (
                      <tr key={asset._id || asset.assetModelId}>
                        <td>{asset.assetType}</td>
                        <td>{asset.assetName}</td>
                        <td>{asset.assetModelId}</td>
                        <td>{asset.repairThreshold}</td>
                        <td>{asset.dealer}</td>
                        <td>{asset.quantity}</td>
                        <td>{formatDate(asset.issueDate)}</td>
                        <td>{formatDate(asset.warrantyDate)}</td>
                        <td>{asset.costPerUnit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Assets;
