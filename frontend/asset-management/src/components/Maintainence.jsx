import React, { useState, useEffect } from "react";
import "./Maintenance.css";
import Warehouse from "./Warehouse";
import Upcoming from "./Upcoming";
import { apiFetch } from "../lib/api";

const formatDate = (value, fallback = "N/A") => {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toLocaleDateString();
};

const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
};

const toIsoDateOrNull = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const normalizeAsset = (asset) => ({
  ...asset,
  _id: asset._id || asset.id || asset.assetModelId,
});

const Maintenance = () => {
  const [view, setView] = useState("assetService");
  const [assets, setAssets] = useState([]);
  const [suggestedRepairs, setSuggestedRepairs] = useState([]);
  const [currentAsset, setCurrentAsset] = useState(null);
  const [currentRepairDate, setCurrentRepairDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [newAsset, setNewAsset] = useState({
    assetType: "",
    assetName: "",
    assetModelId: "",
    dealer: "",
    warrantyDate: "",
    repairSentDate: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    if (view !== "serviceSuggestion") return;

    const controller = new AbortController();
    setLoading(true);
    setError("");

    apiFetch("/api/assetservice", { signal: controller.signal })
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error("Invalid service suggestion data received from server");
        }
        setSuggestedRepairs(data.map(normalizeAsset));
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to load service suggestions");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [view]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    apiFetch("/api/assetservice", { signal: controller.signal })
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error("Invalid asset service data received from server");
        }
        const normalizedData = data.map(normalizeAsset);
        setAssets(normalizedData);
        setSuggestedRepairs(normalizedData);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to load maintenance assets");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  // Derive pagination directly from assets to avoid stale state
  const totalPages = Math.ceil(assets.length / itemsPerPage);
  const currentAssets = assets.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleClickPage = (page) => {
    setCurrentPage(page);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  // Add new asset
  const handleAddAsset = async (e) => {
    e.preventDefault();
    setError("");

    const warrantyIso = toIsoDateOrNull(newAsset.warrantyDate);
    if (newAsset.warrantyDate && !warrantyIso) {
      setError("Please enter a valid warranty date.");
      return;
    }

    const repairSentIso = toIsoDateOrNull(newAsset.repairSentDate);
    if (newAsset.repairSentDate && !repairSentIso) {
      setError("Please enter a valid repair sent date.");
      return;
    }

    const formattedAsset = {
      ...newAsset,
      warrantyDate: warrantyIso,
      repairSentDate: repairSentIso,
    };

    try {
      const addedAsset = await apiFetch("/api/assetservice/add", {
        method: "POST",
        body: JSON.stringify(formattedAsset),
      });

      const normalizedAsset = normalizeAsset(addedAsset);
      setAssets((prevAssets) => [...prevAssets, normalizedAsset]);
      setNewAsset({
        assetType: "",
        assetName: "",
        assetModelId: "",
        dealer: "",
        warrantyDate: "",
        repairSentDate: "",
      });
      setCurrentPage(1);
      setView("viewAsset");
    } catch (err) {
      setError(err.message || "Error adding asset");
    }
  };

  const handleDeleteAsset = async (assetModelId) => {
    if (!assetModelId) {
      setError("Cannot delete: no valid asset model ID provided.");
      return;
    }

    setError("");
    try {
      await apiFetch(
        `/api/assetservice/model/${encodeURIComponent(assetModelId)}`,
        {
          method: "DELETE",
        }
      );

      setAssets((prevAssets) =>
        prevAssets.filter((a) => a.assetModelId !== assetModelId)
      );
      setSuggestedRepairs((prevRepairs) =>
        prevRepairs.filter((a) => a.assetModelId !== assetModelId)
      );

      if (currentAssets.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      }
    } catch (err) {
      setError(err.message || "Error deleting asset");
    }
  };

  const handleExtendAsset = (asset) => {
    if (!asset) {
      setError("Invalid asset selected for extension.");
      return;
    }

    const assetId = asset._id || asset.id || asset.assetModelId;
    if (!assetId) {
      setError("Invalid asset selected: missing ID.");
      return;
    }

    setError("");
    setCurrentAsset({ ...asset, _id: assetId });
    setCurrentRepairDate(toDateInputValue(asset.warrantyDate));
  };

  const handleUpdateAsset = async () => {
    if (!currentAsset || !currentAsset._id) {
      setError("Invalid asset selected for update.");
      return;
    }

    const isoDate = toIsoDateOrNull(currentRepairDate);
    if (!currentRepairDate || !isoDate) {
      setError("Please provide a valid warranty/expiry date.");
      return;
    }

    setError("");
    try {
      const updated = await apiFetch(
        `/api/assets/${encodeURIComponent(currentAsset._id)}`,
        {
          method: "PUT",
          body: JSON.stringify({
            warrantyDate: isoDate,
          }),
        }
      );

      const nextWarrantyDate = updated?.warrantyDate || isoDate;

      const updateAssetInArray = (array) =>
        array.map((asset) => {
          if (
            asset._id === currentAsset._id ||
            asset.id === currentAsset._id ||
            asset.assetModelId === currentAsset._id
          ) {
            return { ...asset, warrantyDate: nextWarrantyDate };
          }
          return asset;
        });

      setAssets((prev) => updateAssetInArray(prev));
      setSuggestedRepairs((prev) => updateAssetInArray(prev));
      setCurrentAsset(null);
      setCurrentRepairDate("");
    } catch (err) {
      setError(err.message || "Failed to update asset");
    }
  };

  return (
    <div className="maintenance-container">
      {/* Sidebar */}
      <div className="sidebar">
        <button
          className={view === "assetService" ? "active" : ""}
          onClick={() => setView("assetService")}
        >
          Asset Service
        </button>
        <button
          className={view === "serviceSuggestion" ? "active" : ""}
          onClick={() => setView("serviceSuggestion")}
        >
          Service Suggestion
        </button>
        <button
          className={view === "warehouse" ? "active" : ""}
          onClick={() => setView("warehouse")}
        >
          Warehouse
        </button>
        <button
          className={view === "upcomingAssets" ? "active" : ""}
          onClick={() => setView("upcomingAssets")}
        >
          Upcoming Assets
        </button>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {error && (
          <div className="red-text" role="alert" style={{ marginBottom: "12px" }}>
            {error}
          </div>
        )}

        {loading &&
          (view === "serviceSuggestion" || view === "viewAsset") && (
            <p>Loading assets...</p>
          )}

        {view === "assetService" && (
          <div>
            <button onClick={() => setView("addAsset")}>Add</button>
            <button onClick={() => setView("viewAsset")}>View</button>
          </div>
        )}

        {view === "serviceSuggestion" && (
          <div className="bg-[#e6f0fa] shadow-md p-6 rounded-md">
            {/* Header */}
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">
                Assets Crossed Repair Threshold
              </h2>
              <span className="text-red-500 font-semibold text-sm">
                Suggested Repairs: {suggestedRepairs.length}
              </span>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300 text-sm">
                <thead className="bg-gray-100 text-left text-sm">
                  <tr>
                    <th className="p-2 border">Asset type</th>
                    <th className="p-2 border">Asset name.</th>
                    <th className="p-2 border">asset model id.</th>
                    <th className="p-2 border">dealer.</th>
                    <th className="p-2 border">repair sent date.</th>
                    <th className="p-2 border">warranty/expiry.</th>
                    <th className="p-2 border">repair count</th>
                    <th className="p-2 border">delete/extend</th>
                  </tr>
                </thead>
                <tbody>
                  {suggestedRepairs.map((asset, index) => (
                    <tr
                      key={
                        asset._id ||
                        asset.id ||
                        asset.assetModelId ||
                        `${asset.assetName}-${index}`
                      }
                      className="bg-white text-red-600"
                    >
                      <td className="p-2 border">{asset.assetType}</td>
                      <td className="p-2 border underline">{asset.assetName}</td>
                      <td className="p-2 border">{asset.assetModelId}</td>
                      <td className="p-2 border">{asset.dealer}</td>
                      <td className="p-2 border">
                        {formatDate(asset.repairSentDate, "-")}
                      </td>
                      <td className="p-2 border">
                        {formatDate(asset.warrantyDate, "N/A")}
                      </td>
                      <td className="p-2 border text-center">
                        {asset.repairCount || 0}
                      </td>
                      <td className="p-2 border flex justify-center space-x-2">
                        <button
                          onClick={() => handleExtendAsset(asset)}
                          className="px-2 py-1 bg-gray-300 rounded hover:bg-gray-400 text-sm"
                        >
                          Extend
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Note */}
            <p className="mt-4 text-sm text-gray-700 italic">
              Note: Software assets are marked red as they approach their expiry
              date and can be extended their expiry date (use extend button)
            </p>
          </div>
        )}

        {view === "addAsset" && (
          <div className="add-asset-form">
            <h2>Add service assets</h2>
            <form onSubmit={handleAddAsset}>
              <div className="input-group">
                <label>Asset Type:</label>
                <input
                  type="text"
                  required
                  value={newAsset.assetType}
                  onChange={(e) =>
                    setNewAsset({ ...newAsset, assetType: e.target.value })
                  }
                />
              </div>
              <div className="input-group">
                <label>Asset Name:</label>
                <input
                  type="text"
                  required
                  value={newAsset.assetName}
                  onChange={(e) =>
                    setNewAsset({ ...newAsset, assetName: e.target.value })
                  }
                />
              </div>
              <div className="input-group">
                <label>Asset Model ID:</label>
                <input
                  type="text"
                  required
                  value={newAsset.assetModelId}
                  onChange={(e) =>
                    setNewAsset({ ...newAsset, assetModelId: e.target.value })
                  }
                />
              </div>
              <div className="input-group">
                <label>Dealer:</label>
                <input
                  type="text"
                  required
                  value={newAsset.dealer}
                  onChange={(e) =>
                    setNewAsset({ ...newAsset, dealer: e.target.value })
                  }
                />
              </div>
              <div className="input-group">
                <label>Warranty Date:</label>
                <input
                  type="date"
                  value={newAsset.warrantyDate}
                  onChange={(e) =>
                    setNewAsset({ ...newAsset, warrantyDate: e.target.value })
                  }
                />
              </div>
              <div className="input-group">
                <label>Repair sent date:</label>
                <input
                  type="date"
                  value={newAsset.repairSentDate}
                  onChange={(e) =>
                    setNewAsset({ ...newAsset, repairSentDate: e.target.value })
                  }
                />
              </div>
              <button type="submit">Add Asset</button>
            </form>
          </div>
        )}

        {view === "viewAsset" && (
          <div className="view-asset-list">
            <h2>Items in Repair</h2>
            <table>
              <thead>
                <tr>
                  <th>Asset Type</th>
                  <th>Asset Name</th>
                  <th>Model ID</th>
                  <th>Dealer</th>
                  <th>Warranty Date</th>
                  <th>Repair sent date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentAssets.map((asset, index) => (
                  <tr
                    key={
                      asset._id ||
                      asset.id ||
                      asset.assetModelId ||
                      `${asset.assetName}-${index}`
                    }
                  >
                    <td>{asset.assetType}</td>
                    <td>{asset.assetName}</td>
                    <td>{asset.assetModelId}</td>
                    <td>{asset.dealer}</td>
                    <td>{formatDate(asset.warrantyDate, "N/A")}</td>
                    <td>{formatDate(asset.repairSentDate, "N/A")}</td>
                    <td>
                      <button
                        onClick={() => handleDeleteAsset(asset.assetModelId)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <button onClick={handlePrevPage} disabled={currentPage <= 1}>
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button
                  key={i + 1}
                  onClick={() => handleClickPage(i + 1)}
                  className={currentPage === i + 1 ? "active" : ""}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={handleNextPage}
                disabled={currentPage >= totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {currentAsset && (
          <div className="extend-modal">
            <h3>Extend Warranty / Expiry Date</h3>
            <label>Warranty / Expiry Date:</label>
            <input
              type="date"
              required
              value={currentRepairDate}
              onChange={(e) => setCurrentRepairDate(e.target.value)}
            />
            <button onClick={handleUpdateAsset}>Update</button>
            <button
              onClick={() => {
                setCurrentAsset(null);
                setCurrentRepairDate("");
              }}
            >
              Cancel
            </button>
          </div>
        )}

        {view === "warehouse" && <Warehouse />}

        {view === "upcomingAssets" && <Upcoming />}
      </div>
    </div>
  );
};

export default Maintenance;
