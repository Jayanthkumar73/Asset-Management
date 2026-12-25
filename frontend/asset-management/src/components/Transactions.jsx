import React, { useEffect, useState } from "react";
import { Pie } from "react-chartjs-2";
import "chart.js/auto";
import "./Transactions.css";
import { apiFetch } from "../lib/api";

const Transactions = () => {
  const [assetsData, setAssetsData] = useState([]);
  const [dealersData, setDealersData] = useState([]);
  const [upcomingAssetsData, setUpcomingAssetsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const [assets, dealers, upcomingAssets] = await Promise.all([
          apiFetch("/api/assets", { signal: controller.signal }),
          apiFetch("/api/dealers", { signal: controller.signal }),
          apiFetch("/upcomingassets", { signal: controller.signal }),
        ]);

        if (
          !Array.isArray(assets) ||
          !Array.isArray(dealers) ||
          !Array.isArray(upcomingAssets)
        ) {
          throw new Error("Invalid overview data received from server");
        }

        setAssetsData(assets);
        setDealersData(dealers);
        setUpcomingAssetsData(upcomingAssets);
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to load transaction overview");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchData();
    return () => controller.abort();
  }, []);

  const data = {
    labels: ["Assets", "Dealers", "Upcoming Assets"],
    datasets: [
      {
        data: [assetsData.length, dealersData.length, upcomingAssetsData.length],
        backgroundColor: ["#36a2eb", "#4caf50", "#ff6384"],
        hoverBackgroundColor: ["#2196f3", "#388e3c", "#e91e63"],
      },
    ],
  };

  const options = {
    plugins: {
      legend: {
        display: true,
        position: "bottom",
        labels: {
          usePointStyle: true,
        },
      },
    },
    maintainAspectRatio: false,
  };

  return (
    <div className="transactions-container">
      <h2>Asset Overview</h2>

      <div className="pie-chart-container">
        {loading && <p>Loading chart...</p>}
        {!loading && error && (
          <p role="alert" style={{ color: "#e53935" }}>
            {error}
          </p>
        )}
        {!loading && !error && <Pie data={data} options={options} />}
      </div>

      <div className="counts-container">
        <p>Total Assets: {assetsData.length}</p>
        <p>Total Dealers: {dealersData.length}</p>
        <p>Total Upcoming Assets: {upcomingAssetsData.length}</p>
      </div>
    </div>
  );
};

export default Transactions;
