import React, { useState, useEffect, useCallback } from "react";
import { apiFetch } from "../lib/api";
import "./Dealers.css";

const INITIAL_DEALER_STATE = {
  dealerName: "",
  dealerId: "",
  assetModelId: "",
  entryDate: "",
};

const formatDate = (value) => {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleDateString();
};

const Dealers = () => {
  const [view, setView] = useState("add");
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [formSuccess, setFormSuccess] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newDealer, setNewDealer] = useState(INITIAL_DEALER_STATE);

  const fetchDealers = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch("/api/dealers", signal ? { signal } : {});
      if (!Array.isArray(data)) {
        throw new Error("Unexpected response format from server.");
      }
      setDealers(data);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Failed to load dealers.");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchDealers(controller.signal);
    return () => controller.abort();
  }, [fetchDealers]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewDealer((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddDealer = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    setFormSuccess(null);

    const dealerName = newDealer.dealerName.trim();
    const dealerId = newDealer.dealerId.trim();
    const assetModelId = newDealer.assetModelId.trim();
    const entryDate = newDealer.entryDate.trim();

    if (!dealerName || !dealerId || !assetModelId) {
      setFormError("Please fill all required fields.");
      return;
    }

    if (entryDate && Number.isNaN(new Date(entryDate).getTime())) {
      setFormError("Please enter a valid entry date.");
      return;
    }

    const payload = {
      dealerName,
      dealerId,
      assetModelId,
      ...(entryDate ? { entryDate } : {}),
    };

    setIsSubmitting(true);
    try {
      await apiFetch("/api/dealers/add", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setNewDealer(INITIAL_DEALER_STATE);
      await fetchDealers();
      setFormSuccess("Dealer added successfully!");
    } catch (err) {
      setFormError(err.message || "Failed to add dealer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="asset-management-container dealers-container">
      <div className="sidebar">
        <button
          className={view === "add" ? "active" : ""}
          onClick={() => setView("add")}
        >
          Add Dealer
        </button>
        <button
          className={view === "view" ? "active" : ""}
          onClick={() => {
            setView("view");
            fetchDealers();
          }}
        >
          View Dealers
        </button>
      </div>

      <div className="main-content">
        {view === "add" && (
          <div className="add-dealer-form">
            <h2>Add Dealer</h2>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            {formSuccess && <p className="form-success" role="status">{formSuccess}</p>}
            <form onSubmit={handleAddDealer}>
              <label>
                Dealer Name:
                <input
                  type="text"
                  name="dealerName"
                  value={newDealer.dealerName}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Dealer ID:
                <input
                  type="text"
                  name="dealerId"
                  value={newDealer.dealerId}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Asset Model ID:
                <input
                  type="text"
                  name="assetModelId"
                  value={newDealer.assetModelId}
                  onChange={handleInputChange}
                  required
                />
              </label>
              <label>
                Entry Date:
                <input
                  type="date"
                  name="entryDate"
                  value={newDealer.entryDate}
                  onChange={handleInputChange}
                />
              </label>
              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Adding..." : "Add Dealer"}
              </button>
            </form>
          </div>
        )}

        {view === "view" && (
          <div className="dealer-list">
            <h2>Dealer List</h2>
            {loading ? (
              <p>Loading...</p>
            ) : error ? (
              <p className="form-error" role="alert">{error}</p>
            ) : dealers.length === 0 ? (
              <p>No dealers available.</p>
            ) : (
              <div className="table-wrapper">
                <table className="dealer-table">
                  <thead>
                    <tr>
                      <th>Dealer Name</th>
                      <th>Dealer ID</th>
                      <th>Asset Model ID</th>
                      <th>Entry Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dealers.map((dealer) => (
                      <tr key={dealer._id || dealer.dealerId}>
                        <td>{dealer.dealerName}</td>
                        <td>{dealer.dealerId}</td>
                        <td>{dealer.assetModelId}</td>
                        <td>{formatDate(dealer.entryDate)}</td>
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

export default Dealers;
