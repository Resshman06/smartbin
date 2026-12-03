import { useEffect, useState } from "react";
import "./Dashboard.css";
import { mockBins, mockAlerts, mockCollections } from "../data/dashboardData";

const API_BASE_URL = "http://localhost/smartbin/backendStuff/public";

function Dashboard() {
  // Backend Data
  const [summary, setSummary] = useState(null);
  const [bins, setBins] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [collections, setCollections] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch Dashboard Data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");      
        const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

        if (USE_MOCK) {
          // Use mock data
          const mockSummary = {
            total_bins: mockBins.length,
            needs_collection: mockBins.filter((bin) => bin.status === "needs_collection").length,
            faulty: mockBins.filter((bin) => bin.status === "fault").length,
            avg_fill: (mockBins.reduce((total, bin) => total + bin.fill_percent, 0) / mockBins.length).toFixed(1)
          };
     
          setSummary(mockSummary);      
          setBins(mockBins);      
          setAlerts(mockAlerts);     
          setCollections(mockCollections);    
        } else {    
          // Use backend API
          const [
            summaryResponse, binsResponse, alertsResponse
          ] = await Promise.all([
            fetch(`${API_BASE_URL}/api/v1/summary`),
            fetch(`${API_BASE_URL}/api/v1/bins`),
            fetch(`${API_BASE_URL}/api/v1/alerts?resolved=0`)
          ]);
        
          if (!summaryResponse.ok || !binsResponse.ok || !alertsResponse.ok      ) {
            throw new Error("Unable to retrieve dashboard data.");
          }
        
          const summaryData = await summaryResponse.json();      
          const binsData = await binsResponse.json();       
          const alertsData = await alertsResponse.json();
        
          setSummary(summaryData);      
          setBins(Array.isArray(binsData) ? binsData : binsData.bins || []);       
          setAlerts(Array.isArray(alertsData) ? alertsData : alertsData.alerts || []);
        
          // Collection history API is not available yet        
          setCollections([]);      
        }
      } catch (err) {
        console.error("Dashboard Error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  // Summary Cards Configuration
  const summaryCards = [
    {
      title: "Total Bins",
      value: summary?.total_bins ?? 0,
      description: "Across 10 apartment blocks",
      icon: "fa-trash-can",
      color: "cyan"
    },
    {
      title: "Needs Collection",
      value: summary?.needs_collection ?? 0,
      description: "Bins above collection threshold",
      icon: "fa-truck",
      color: "orange"
    },
    {
      title: "Faulty Bins",
      value: summary?.faulty ?? 0,
      description: "Require sensor inspection",
      icon: "fa-triangle-exclamation",
      color: "red"
    },
    {
      title: "Average Fill",
      value: `${summary?.avg_fill ?? 0}%`,
      description: "Across all bins",
      icon: "fa-chart-line",
      color: "green"
    }
  ];

  // Bin Status Overview
  const binStatuses = [
    {
      name: "OK",
      value: bins.filter((bin) => bin.status === "ok").length
    },
    {
      name: "Needs Collection",
      value: bins.filter((bin) => bin.status === "needs_collection").length
    },
    {
      name: "Fault",
      value: bins.filter((bin) => bin.status === "fault").length
    }
  ];

  const totalBins = binStatuses.reduce((total, item) => total + item.value,0);

  // Status Colours
  const statusColors = {
    "OK": "#51CF66",
    "Needs Collection": "#FFA94D",
    "Fault": "#FF6B6B"
  };

  // Calculate Doughnut Chart Segments
  let currentPercentage = 0;

  const chartGradient = binStatuses
    .map((item) => {
      const start = currentPercentage;
      const percentage = totalBins? (item.value / totalBins) * 100: 0;
      currentPercentage += percentage;
      return `${statusColors[item.name]} ${start}% ${currentPercentage}%`;
    })
    .join(", ");

  return (
    <div className="dashboard-page">
      {/* Dashboard Heading */}
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Overview of smart waste monitoring system</p>
        </div>

        <div className="dashboard-date">
          <i className="fa-regular fa-calendar"></i>
          <span>System Overview</span>
        </div>
      </div>

      {loading && (<p>Loading dashboard data...</p>)}
      {/* {error && (<p className="dashboard-error">{error}</p>)} */}

      {/* Summary Cards */}
      <section className="summary-grid">
        {summaryCards.map((card) => (
          <div className="summary-card" key={card.title}>
            <div className={`summary-icon ${card.color}`}>
              <i className={`fa-solid ${card.icon}`}></i>
            </div>

            <div className="summary-info">
              <p>{card.title}</p>
              <h2>{card.value}</h2>
              <span>{card.description}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Main Dashboard Layout */}
      <section className="dashboard-grid">

        {/* Bin Status Overview */}
        <div className="dashboard-panel status-panel">
          <div className="panel-header">
            <div>
              <h3>Bin Status Overview</h3>
              <p>Current status of {totalBins} smart bins</p>
            </div>
            <i className="fa-solid fa-chart-pie panel-heading-icon"></i>
          </div>

          <div className="status-chart-area">

            {/* CSS Doughnut Chart */}
            <div className="doughnut-chart" style={{background: totalBins ? `conic-gradient(${chartGradient})` : "#24406B"}}>
              <div className="doughnut-inner">
                <h2>{totalBins}</h2>
                <span>Total Bins</span>
              </div>
            </div>

            {/* Chart Legend */}
            <div className="status-legend">
              {binStatuses.map((item) => (
                <div className="legend-item" key={item.name}>
                  <div className="legend-label">
                    <span className="legend-dot" style={{backgroundColor: statusColors[item.name]}}></span>
                    <span>{item.name}</span>
                  </div>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="dashboard-panel alerts-panel">
          <div className="panel-header">
            <div>
              <h3>Recent Alerts</h3>
              <p>Latest notifications from smart bins</p>
            </div>
          </div>

          <div className="alert-list">
            {alerts.length > 0 ? (
              alerts.slice(0, 5).map((alert, index) => {
                const alertType = alert.type || alert.alert_type || "Alert";
                const isLowBattery = alertType.toLowerCase().includes("battery");

                return (
                  <div className="alert-item" key={alert.id ?? index}>
                    <div className={`alert-icon ${isLowBattery ? "red" : "orange"}`}>
                      <i className={`fa-solid ${isLowBattery ? "fa-battery-quarter" : "fa-trash-can" }`}></i>
                    </div>
                    <div className="alert-info">
                      <h4>{alert.type === "overflow_risk"? "Overflow Risk": alert.type === "low_battery"? "Low Battery": alert.type}</h4>
                      <div className="alert-reading">
                        <span>{alert.message}</span>
                        {!isLowBattery && (
                          <div className="alert-progress">
                            <div className="alert-progress-fill" style={{width: alert.reading_value}}></div>
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="alert-time">{alert.created_at || alert.time || ""}</span>
                  </div>
                );
              })
            ) : (<p>No recent alerts.</p>)}
          </div>
          <a href="/alerts" className="view-all-link">
            View all alerts<i className="fa-solid fa-arrow-right"></i>
          </a>
        </div>
      </section>

      {/* Recent Collection Activities */}
      <section className="dashboard-panel collection-panel">
        <div className="panel-header">
          <div>
            <h3>Recent Collection Activities</h3>
            <p>Latest bin collection records</p>
          </div>
          <i className="fa-solid fa-truck panel-heading-icon"></i>
        </div>

        <div className="collection-table-wrapper">
          <table className="collection-table">
            <thead>
              <tr>
                <th>Bin ID</th>
                <th>Location</th>
                <th>Driver</th>
                <th>Collection Time</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {collections.length > 0 ? (
                collections.map((collection, index) => (
                  <tr key={collection.id ?? index}>
                    <td className="bin-id">{collection.bin_id}</td>
                    <td>{bins.find((bin) => bin.id === collection.bin_id)?.block_name}</td>
                    <td>{collection.driver_name}</td>                   
                    <td>{collection.collected_at}</td>
                    <td>
                      <span className="collection-status">
                        <i className="fa-solid fa-circle-check"></i>Completed
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5">No collection history available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;