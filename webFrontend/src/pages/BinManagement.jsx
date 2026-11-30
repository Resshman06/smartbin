import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./BinManagement.css";

const API_BASE_URL = "http://localhost/smartbin/backendStuff/public";

function BinManagement() {
  const [bins, setBins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search and Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBlock, setSelectedBlock] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Fetch Bin Data
  useEffect(() => {
    const fetchBins = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_BASE_URL}/api/v1/bins`);

        if (!response.ok) {
          throw new Error("Unable to retrieve bin information.");
        }

        const result = await response.json();

        if (result.success === false) {
          throw new Error(result.error || "Unable to retrieve bins.");
        }

        const binData = Array.isArray(result.data) ? result.data : Array.isArray(result) ? result: [];
        setBins(binData);
      } catch (err) {
        console.error("Bin Management API Error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchBins();
  }, []);

  // Summary Cards
  const summaryCards = [
    {
      title: "Total Bins",
      value: bins.length,
      description: "Registered smart bins",
      icon: "fa-trash-can",
      color: "cyan"
    },
    {
      title: "OK Bins",
      value: bins.filter(bin => bin.status === "ok").length,
      description: "Operating normally",
      icon: "fa-circle-check",
      color: "green"
    },
    {
      title: "Needs Collection",
      value: bins.filter(bin => bin.status === "needs_collection").length,
      description: "Require waste collection",
      icon: "fa-truck",
      color: "orange"
    },
    {
      title: "Faulty Bins",
      value: bins.filter(bin => bin.status === "fault").length,
      description: "Require inspection",
      icon: "fa-triangle-exclamation",
      color: "red"
    }
  ];

  // Get Unique Blocks for Filter
  const blocks = useMemo(() => {
    return [
      ...new Set(bins.map(bin => bin.block || bin.location).filter(Boolean))
    ].sort();
  }, [bins]);

  // Search and Filter Logic
  const filteredBins = bins.filter(bin => {
    const binCode = String(bin.bin_code || bin.bin_id || "").toLowerCase();
    const block = bin.block || bin.location || "";
    const status = bin.status || "";

    const matchesSearch = binCode.includes(searchTerm.toLowerCase());
    const matchesBlock =selectedBlock === "all" || block === selectedBlock;
    const matchesStatus =selectedStatus === "all" || status === selectedStatus;
    return matchesSearch && matchesBlock && matchesStatus;
  });

  // Status Display
  const getStatusLabel = (status) => {
    switch (status) {
      case "ok":
        return "OK";
      case "needs_collection":
        return "Needs Collection";
      case "fault":
        return "Fault";
      default:
        return status || "Unknown";
    }
  };

  return (
    <div className="bin-page">
      {/* Page Header */}
      <div className="bin-page-header">
        <div className="bin-page-heading">
          <div className="bin-page-title-icon">
            <i className="fa-solid fa-trash-can"></i>
          </div>

          <div>
            <h1>Bin Management</h1>
            <p>Manage and monitor all registered smart bins</p>
          </div>
        </div>

        <div className="bin-page-header-info">
          <i className="fa-solid fa-database"></i>Smart Bin System</div>
      </div>

      {/* Page Content */}
      <div className="bin-page-content">
        {loading && (
          <div className="bin-loading">
            <i className="fa-solid fa-spinner fa-spin"></i>Loading bin information...
          </div>
        )}

        {error && (
          <div className="bin-error">
            <i className="fa-solid fa-circle-exclamation"></i>{error}</div>
        )}

        {/* Bin Status Overview */}
        <section className="bin-overview-panel">
          <h3>Bin Status Overview</h3>
          <h2 className="bin-total-number">{bins.length}</h2>
          
          {/* Segmented Status Bar */}
          <div className="bin-status-bar">
            {summaryCards.slice(1).map(card => (
              <div key={card.title} className={`bin-status-segment ${card.color}`} 
                style={{ width: bins.length > 0 ? `${(card.value / bins.length) * 100}%` : "0%"}}
              ></div>
            ))}
          </div>
          
          {/* Status Numbers */}
          <div className="bin-status-counts">{summaryCards.slice(1).map(card => (
            <div className="bin-status-count" key={card.title}>
              <h3 className={card.color}>{card.value}</h3>
              <span>{card.title}</span>
            </div>
          ))}</div>
        </section>

        {/* Bin Information Panel */}
        <section className="bin-table-panel">
          <div className="bin-panel-header">
            <div>
              <h3>Bin Information</h3>
              <p>View, search and manage your smart bins</p>
            </div>
            <span className="bin-total-label">{filteredBins.length} Bins Found</span>
          </div>

          {/* Search and Filters */}
          <div className="bin-filter-area">
            <div className="bin-search-box">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input type="text" placeholder="Search by Bin ID..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}/>
            </div>

            <div className="bin-filter-select">
              <i className="fa-solid fa-location-dot"></i>
              <select value={selectedBlock} onChange={e => setSelectedBlock(e.target.value)}>
                <option value="all">All Blocks</option>
                {blocks.map(block => (<option value={block} key={block}>{block}</option>))}
              </select>
            </div>

            <div className="bin-filter-select">
              <i className="fa-solid fa-filter"></i>
              <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)}>
                <option value="all">All Status</option>
                <option value="ok">OK</option>
                <option value="needs_collection">Needs Collection</option>
                <option value="fault">Fault</option>
              </select>
            </div>

            <button className="bin-reset-button" onClick={() => {setSearchTerm("");setSelectedBlock("all");setSelectedStatus("all");}}>
              <i className="fa-solid fa-rotate-left"></i>Reset
            </button>
          </div>

          {/* Bin Information Table */}
          <div className="bin-table-wrapper">
            <table className="bin-information-table">
              <thead>
                <tr>
                  <th>Bin ID</th>
                  <th>Block / Location</th>
                  <th>Fill Level</th>
                  <th>Battery</th>
                  <th>Status</th>
                  <th>Last Reading</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBins.length > 0 ? (
                  filteredBins.map((bin, index) => {
                    const fill = Number(bin.fill_percent || 0);
                    const battery = Number(bin.battery_percent || 0);

                    return (
                      <tr key={bin.id ?? index}>
                        <td className="bin-table-id">{bin.bin_code || bin.bin_id || `Bin ${index + 1}`}</td>
                        <td>{bin.block || bin.location || "-"}</td>
                        <td>
                          <div className="bin-fill-cell">
                            <div className="bin-fill-track">
                              <div
                                className={`bin-fill-value ${ fill >= 80 ? "high" : ""}`}
                                style={{ width: `${Math.min(100, Math.max(0, fill))}%`}}
                              ></div>
                            </div>
                            <span>{fill}%</span>
                          </div>
                        </td>

                        <td>
                          <div className="bin-battery-cell">
                            <i className={`fa-solid ${battery < 15 ? "fa-battery-quarter battery-low": "fa-battery-full battery-normal"}`}></i>
                            <span>{battery}%</span>
                          </div>
                        </td>

                        <td>
                          <span className={`bin-status-badge ${bin.status || "unknown"}`}>
                            <span className="bin-status-dot"></span>{getStatusLabel(bin.status)}
                          </span>
                        </td>

                        <td>{bin.last_reading_at ? new Date(bin.last_reading_at).toLocaleString() : "No reading"}</td>
                        <td>
                          <Link to={`/bins/${bin.id}`} className="bin-view-button">
                            View Details<i className="fa-solid fa-arrow-right"></i>
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="7" className="bin-empty-message">
                      {loading ? "Loading bins...": "No bins found matching your search."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

export default BinManagement;