import { useEffect, useMemo, useState } from "react";
import "./AlertsCollection.css";

const API_BASE_URL = "http://localhost/smartbin/backendStuff/public";

// Fixed block positions on the custom SVG campus/apartment map (viewBox: 920 x 520)
const BLOCK_COORDS = {
  Depot: { x: 460, y: 270, label: "Central Depot", area: "Main Gate" },
  "Block A": { x: 200, y: 120, label: "Block A", area: "North Wing" },
  "Block B": { x: 420, y: 105, label: "Block B", area: "North Central" },
  "Block C": { x: 685, y: 130, label: "Block C", area: "Northeast Court" },
  "Block D": { x: 175, y: 315, label: "Block D", area: "West Residences" },
  "Block E": { x: 310, y: 420, label: "Block E", area: "South West" },
  "Block F": { x: 625, y: 410, label: "Block F", area: "South East" },
  "Block G": { x: 760, y: 275, label: "Block G", area: "East Plaza" }
};

function AlertsCollection() {
  // Backend Data
  const [bins, setBins] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [routeData, setRouteData] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  // Map & Filter State
  const [mapFilter, setMapFilter] = useState("all"); // all | overflow | low_battery
  const [selectedBlock, setSelectedBlock] = useState("all");
  const [focusedBlock, setFocusedBlock] = useState(null);

  // Route Assignment State (F3)
  const [assignDriverName, setAssignDriverName] = useState("");
  const [routeAssignedTo, setRouteAssignedTo] = useState("");

  // Collection Confirmation Form State (Spec #5)
  const [confirmBinId, setConfirmBinId] = useState("");
  const [driverName, setDriverName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Fetch Alerts, Bins, and Route Data (Matches Dashboard.jsx & BinManagement.jsx)
  const fetchAlertsAndCollectionData = async () => {
    try {
      setLoading(true);
      setError("");

      const [alertsResponse, binsResponse, routeResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/alerts?resolved=0`),
        fetch(`${API_BASE_URL}/api/v1/bins`),
        fetch(`${API_BASE_URL}/api/v1/route`)
      ]);

      if (!alertsResponse.ok || !binsResponse.ok || !routeResponse.ok) {
        throw new Error("Unable to retrieve alerts and collection data.");
      }

      const alertsResult = await alertsResponse.json();
      const binsResult = await binsResponse.json();
      const routeResult = await routeResponse.json();

      if (
        alertsResult.success === false ||
        binsResult.success === false ||
        routeResult.success === false
      ) {
        throw new Error(
          alertsResult.error ||
            binsResult.error ||
            routeResult.error ||
            "Unable to retrieve alerts and collection data."
        );
      }

      const alertList = Array.isArray(alertsResult.data)
        ? alertsResult.data
        : Array.isArray(alertsResult)
        ? alertsResult
        : alertsResult.alerts || [];

      const binList = Array.isArray(binsResult.data)
        ? binsResult.data
        : Array.isArray(binsResult)
        ? binsResult
        : binsResult.bins || [];

      const normalizedRoute = routeResult.data || routeResult;

      setAlerts(alertList);
      setBins(binList);
      setRouteData(normalizedRoute);
    } catch (err) {
      console.error("Alerts & Collection API Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlertsAndCollectionData();
  }, []);

  // Derived Metrics for Summary Cards (Spec #1)
  const openAlerts = useMemo(() => alerts.filter((a) => !a.resolved), [alerts]);

  const overflowCount = useMemo(
    () =>
      openAlerts.filter((a) =>
        String(a.type || a.alert_type || "").toLowerCase().includes("overflow")
      ).length,
    [openAlerts]
  );

  const lowBatteryCount = useMemo(
    () =>
      openAlerts.filter((a) =>
        String(a.type || a.alert_type || "").toLowerCase().includes("battery")
      ).length,
    [openAlerts]
  );

  const pendingBins = useMemo(
    () => bins.filter((b) => b.status === "needs_collection"),
    [bins]
  );

  // Set default bin in confirmation dropdown once bins load
  useEffect(() => {
    if (pendingBins.length > 0 && !confirmBinId) {
      setConfirmBinId(String(pendingBins[0].id));
    } else if (pendingBins.length === 0) {
      setConfirmBinId("");
    }
  }, [pendingBins, confirmBinId]);

  // Group Bins Needing Collection by Block (Spec #3)
  const groupedCollectionList = useMemo(() => {
    const groups = {};
    pendingBins.forEach((bin) => {
      const block = bin.block || bin.location || "Unassigned Block";
      if (!groups[block]) groups[block] = [];
      groups[block].push(bin);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [pendingBins]);

  // Normalize Route Stops from GET /api/v1/route (Spec #4)
  const routeStops = useMemo(() => {
    if (!routeData) return [];
    const rawStops = routeData.stops || routeData.route || [];
    return rawStops.map((stop, index) => {
      const blockName =
        stop.block || stop.location || `Block ${String.fromCharCode(65 + index)}`;
      const stopBins =
        stop.bins ||
        pendingBins.filter((b) => (b.block || b.location) === blockName);
      return {
        stopNumber: stop.stop_number || index + 1,
        block: blockName,
        bins: stopBins
      };
    });
  }, [routeData, pendingBins]);

  const totalRouteDistance = useMemo(() => {
    if (routeData && typeof routeData.total_distance_km === "number") {
      return routeData.total_distance_km;
    }
    if (routeData && typeof routeData.total_distance === "number") {
      return routeData.total_distance;
    }
    return 0;
  }, [routeData]);

  // Unique Blocks Available from Backend Bins
  const availableBlocks = useMemo(() => {
    return [
      ...new Set(bins.map((b) => b.block || b.location).filter(Boolean))
    ].sort();
  }, [bins]);

  // Map Block Summaries (Combines backend bins + alerts per block for SVG map)
  const blockNodes = useMemo(() => {
    return Object.entries(BLOCK_COORDS)
      .filter(([name]) => name !== "Depot")
      .map(([blockName, coords]) => {
        const blockBins = bins.filter(
          (b) => (b.block || b.location) === blockName
        );
        const blockAlerts = openAlerts.filter((a) => {
          if (a.block) return a.block === blockName;
          const matchedBin = bins.find(
            (b) =>
              String(b.id) === String(a.bin_id) ||
              (b.bin_code && b.bin_code === a.bin_code)
          );
          return (
            matchedBin && (matchedBin.block || matchedBin.location) === blockName
          );
        });

        const hasOverflow =
          blockBins.some((b) => b.status === "needs_collection") ||
          blockAlerts.some((a) =>
            String(a.type || a.alert_type || "").toLowerCase().includes("overflow")
          );
        const hasLowBattery =
          blockBins.some((b) => Number(b.battery_percent ?? 100) < 15) ||
          blockAlerts.some((a) =>
            String(a.type || a.alert_type || "").toLowerCase().includes("battery")
          );
        const hasFault = blockBins.some((b) => b.status === "fault");

        let state = "ok";
        if (hasFault) state = "fault";
        else if (hasOverflow) state = "overflow";
        else if (hasLowBattery) state = "low_battery";

        const maxFill = blockBins.length
          ? Math.max(...blockBins.map((b) => Number(b.fill_percent || 0)))
          : 0;

        return {
          name: blockName,
          ...coords,
          bins: blockBins,
          alerts: blockAlerts,
          state,
          maxFill
        };
      });
  }, [bins, openAlerts]);

  // Filter Map Nodes
  const visibleBlockNodes = useMemo(() => {
    return blockNodes.filter((node) => {
      if (selectedBlock !== "all" && node.name !== selectedBlock) return false;
      if (mapFilter === "overflow") return node.state === "overflow";
      if (mapFilter === "low_battery") return node.state === "low_battery";
      return true;
    });
  }, [blockNodes, selectedBlock, mapFilter]);

  // Build SVG Route Polyline Coordinates (Depot -> Stop 1 -> Stop 2 ...)
  const routePolylinePoints = useMemo(() => {
    if (routeStops.length === 0) return "";
    const points = [BLOCK_COORDS.Depot];
    routeStops.forEach((stop) => {
      if (BLOCK_COORDS[stop.block]) {
        points.push(BLOCK_COORDS[stop.block]);
      }
    });
    return points.map((p) => `${p.x},${p.y}`).join(" ");
  }, [routeStops]);

  // Assign Route Handler (F3 - Frontend session state; backend has no POST /route/assign endpoint yet)
  const handleAssignRoute = (e) => {
    e.preventDefault();
    const trimmed = assignDriverName.trim();
    if (!trimmed || routeStops.length === 0) return;

    const firstStop = routeStops[0].block;
    setRouteAssignedTo(trimmed);
    setDriverName(trimmed);

    setWorkers((prev) => {
      const existing = prev.find(
        (w) => w.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) {
        return prev.map((w) =>
          w.name.toLowerCase() === trimmed.toLowerCase()
            ? {
                ...w,
                assignedRoute: `Optimized (${routeStops.length} stops)`,
                nextStop: firstStop,
                status: "on_route"
              }
            : w
        );
      }
      return [
        ...prev,
        {
          id: `COL-${prev.length + 1}`,
          name: trimmed,
          assignedRoute: `Optimized (${routeStops.length} stops)`,
          currentBlock: "Depot",
          nextStop: firstStop,
          progress: 0,
          status: "on_route",
          color: "#22D3EE"
        }
      ];
    });

    setStatusMessage(
      `Route (${routeStops.length} stops, ${totalRouteDistance} km) assigned to ${trimmed}.`
    );
  };

  // Confirm Pickup Handler (Spec #5 - POST /api/v1/collections)
  const handleConfirmPickup = async (e) => {
    e.preventDefault();
    if (!confirmBinId || !driverName.trim()) return;

    const targetBin = bins.find((b) => String(b.id) === String(confirmBinId));
    if (!targetBin) return;

    setSubmitting(true);
    setError("");
    setStatusMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/collections`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          bin_id: Number(targetBin.id),
          driver_name: driverName.trim()
        })
      });

      if (!response.ok) {
        const errResult = await response.json().catch(() => ({}));
        throw new Error(errResult.error || "Unable to confirm collection.");
      }

      const result = await response.json();
      if (result.success === false) {
        throw new Error(result.error || "Unable to confirm collection.");
      }

      const binLabel =
        targetBin.bin_code || targetBin.bin_id || `BIN-${targetBin.id}`;

      // Record confirmed collection in session history (backend has no GET collection-history endpoint yet)
      setHistory((prev) => [
        {
          id: result.data?.id ?? Date.now(),
          bin_code: binLabel,
          driver_name: driverName.trim(),
          collected_at: new Date().toLocaleString()
        },
        ...prev
      ]);

      // Refresh live backend state (bins, alerts, and route)
      await fetchAlertsAndCollectionData();

      setStatusMessage(
        `Pickup confirmed for ${binLabel} by ${driverName.trim()}.`
      );
    } catch (err) {
      console.error("Collection Confirmation Error:", err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Helper to resolve bin display code for alerts
  const getAlertBinLabel = (alert) => {
    if (alert.bin_code) return alert.bin_code;
    const found = bins.find((b) => String(b.id) === String(alert.bin_id));
    return found
      ? found.bin_code || found.bin_id || `BIN-${found.id}`
      : `BIN-${alert.bin_id}`;
  };

  const formatAlertType = (type) => {
    const raw = String(type || "Alert").toLowerCase();
    if (raw.includes("overflow")) return "Overflow";
    if (raw.includes("battery")) return "Low Battery";
    if (raw.includes("fault") || raw.includes("offline")) return "Offline / Fault";
    return type || "Alert";
  };

  const summaryCards = [
    {
      title: "Total Open Alerts",
      value: openAlerts.length,
      description: "Active bin notifications",
      icon: "fa-bell",
      color: "cyan"
    },
    {
      title: "Overflow Alerts",
      value: overflowCount,
      description: "Bins at or above fill threshold",
      icon: "fa-trash-can-arrow-up",
      color: "red"
    },
    {
      title: "Low-Battery Alerts",
      value: lowBatteryCount,
      description: "Sensors below battery limit",
      icon: "fa-battery-quarter",
      color: "orange"
    },
    {
      title: "Pending Collections",
      value: pendingBins.length,
      description: `Across ${routeStops.length} route stops`,
      icon: "fa-truck-fast",
      color: "green"
    }
  ];

  return (
    <div className="alerts-page">
      {/* Page Header */}
      <div className="alerts-header">
        <div className="alerts-heading">
          <div className="alerts-title-icon">
            <i className="fa-solid fa-route"></i>
          </div>
          <div>
            <h1>Alerts & Collection</h1>
            <p>Monitor active bin alerts, collection routes, and pickup confirmations</p>
          </div>
        </div>

        <div className="alerts-header-meta">
          <div className="route-distance-pill">
            <i className="fa-solid fa-diamond-turn-right"></i>
            <span>
              Total Route Distance: <strong>{totalRouteDistance} km</strong>
            </span>
          </div>
        </div>
      </div>

      {loading && (
        <div className="alerts-banner info">
          <i className="fa-solid fa-spinner fa-spin"></i> Loading alerts and collection data...
        </div>
      )}

      {error && (
        <div className="alerts-banner error">
          <i className="fa-solid fa-circle-exclamation"></i>
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {statusMessage && (
        <div className="alerts-banner success">
          <i className="fa-solid fa-circle-check"></i>
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage("")}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      {/* 1. Summary Cards */}
      <section className="alerts-summary-grid">
        {summaryCards.map((card) => (
          <div className="alerts-summary-card" key={card.title}>
            <div className={`alerts-summary-icon ${card.color}`}>
              <i className={`fa-solid ${card.icon}`}></i>
            </div>
            <div className="alerts-summary-info">
              <p>{card.title}</p>
              <h2>{card.value}</h2>
              <span>{card.description}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Centerpiece: Status Map + Live Worker Tracking */}
      <section className="operations-split-grid">
        {/* Left: Custom Interactive SVG Campus / Block Map */}
        <div className="ops-panel map-panel">
          <div className="ops-panel-header">
            <div>
              <h3>Collection & Alert Status Map</h3>
              <p>Click any block to inspect bin status and active collection stops</p>
            </div>

            <div className="map-controls">
              <div className="map-filter-pills">
                <button
                  type="button"
                  className={mapFilter === "all" ? "active" : ""}
                  onClick={() => setMapFilter("all")}
                >
                  All
                </button>
                <button
                  type="button"
                  className={mapFilter === "overflow" ? "active red" : ""}
                  onClick={() => setMapFilter("overflow")}
                >
                  Overflow
                </button>
                <button
                  type="button"
                  className={mapFilter === "low_battery" ? "active orange" : ""}
                  onClick={() => setMapFilter("low_battery")}
                >
                  Low Battery
                </button>
              </div>

              <select
                className="map-block-select"
                value={selectedBlock}
                onChange={(e) => setSelectedBlock(e.target.value)}
              >
                <option value="all">All Blocks</option>
                {(availableBlocks.length > 0
                  ? availableBlocks
                  : Object.keys(BLOCK_COORDS).filter((k) => k !== "Depot")
                ).map((blk) => (
                  <option key={blk} value={blk}>
                    {blk}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="svg-map-container">
            {/* Floating Route Overview Overlay */}
            <div className="map-overlay-card">
              <h4>ROUTE OVERVIEW</h4>
              <div className="overlay-legend-list">
                <div className="overlay-legend-row">
                  <span className="dot red"></span>
                  <span>Overflow Alert</span>
                  <strong>{overflowCount}</strong>
                </div>
                <div className="overlay-legend-row">
                  <span className="dot orange"></span>
                  <span>Low Battery</span>
                  <strong>{lowBatteryCount}</strong>
                </div>
                <div className="overlay-legend-row">
                  <span className="dot green"></span>
                  <span>Normal / OK</span>
                  <strong>{bins.filter((b) => b.status === "ok").length}</strong>
                </div>
                <div className="overlay-legend-row">
                  <span className="dot cyan"></span>
                  <span>Route Stops</span>
                  <strong>{routeStops.length}</strong>
                </div>
              </div>
              <div className="overlay-divider"></div>
              <div className="overlay-metric">
                <span>Total Distance</span>
                <strong>{totalRouteDistance} km</strong>
              </div>
            </div>

            {/* Interactive SVG Map */}
            <svg
              viewBox="0 0 920 520"
              className="campus-svg-map"
              role="img"
              aria-label="SmartBin Campus Map"
            >
              <defs>
                <pattern
                  id="gridPattern"
                  width="40"
                  height="40"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="#162B47"
                    strokeWidth="1"
                  />
                </pattern>
                <filter
                  id="cyanGlow"
                  x="-30%"
                  y="-30%"
                  width="160%"
                  height="160%"
                >
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Map Grid Background */}
              <rect width="920" height="520" fill="#0A1525" rx="12" />
              <rect width="920" height="520" fill="url(#gridPattern)" rx="12" />

              {/* Campus Road Network */}
              <g
                stroke="#1C3557"
                strokeWidth="14"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <path d="M 175 120 L 760 120" />
                <path d="M 175 270 L 760 270" />
                <path d="M 175 415 L 760 415" />
                <path d="M 200 120 L 200 415" />
                <path d="M 460 105 L 460 415" />
                <path d="M 700 120 L 700 415" />
              </g>
              <g
                stroke="#294A75"
                strokeWidth="1.5"
                strokeDasharray="6 6"
                fill="none"
              >
                <path d="M 175 120 L 760 120" />
                <path d="M 175 270 L 760 270" />
                <path d="M 175 415 L 760 415" />
                <path d="M 200 120 L 200 415" />
                <path d="M 460 105 L 460 415" />
                <path d="M 700 120 L 700 415" />
              </g>

              {/* Recommended Collection Route Path */}
              {routePolylinePoints && (
                <polyline
                  points={routePolylinePoints}
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="4"
                  strokeDasharray="10 6"
                  filter="url(#cyanGlow)"
                  className="animated-route-line"
                />
              )}

              {/* Depot Node */}
              <g
                transform={`translate(${BLOCK_COORDS.Depot.x}, ${BLOCK_COORDS.Depot.y})`}
              >
                <circle
                  r="24"
                  fill="rgba(34, 211, 238, 0.16)"
                  stroke="#22D3EE"
                  strokeWidth="2"
                />
                <circle r="15" fill="#22D3EE" />
                <text
                  y="5"
                  textAnchor="middle"
                  fill="#04222B"
                  fontSize="12"
                  fontWeight="700"
                >
                  HQ
                </text>
                <rect
                  x="-46"
                  y="24"
                  width="92"
                  height="22"
                  rx="6"
                  fill="#0E2238"
                  stroke="#24406B"
                />
                <text
                  y="38"
                  textAnchor="middle"
                  fill="#E6F1FF"
                  fontSize="11"
                  fontWeight="600"
                >
                  Central Depot
                </text>
              </g>

              {/* Apartment Block Nodes */}
              {visibleBlockNodes.map((node) => {
                const stopInfo = routeStops.find((s) => s.block === node.name);
                const stateColor =
                  node.state === "overflow"
                    ? "#FF6B6B"
                    : node.state === "low_battery"
                    ? "#FFA94D"
                    : node.state === "fault"
                    ? "#FF6B6B"
                    : "#51CF66";

                const isSelected = focusedBlock === node.name;

                return (
                  <g
                    key={node.name}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="map-block-node"
                    onClick={() =>
                      setFocusedBlock(isSelected ? null : node.name)
                    }
                    style={{ cursor: "pointer" }}
                  >
                    {(node.state === "overflow" ||
                      node.state === "low_battery") && (
                      <circle
                        r="28"
                        fill="none"
                        stroke={stateColor}
                        strokeWidth="2"
                        opacity="0.45"
                      />
                    )}

                    <circle
                      r="20"
                      fill="#172A45"
                      stroke={isSelected ? "#22D3EE" : stateColor}
                      strokeWidth={isSelected ? "3.5" : "2.5"}
                    />
                    <circle r="8" fill={stateColor} />

                    {stopInfo && (
                      <g transform="translate(16, -16)">
                        <circle
                          r="11"
                          fill="#22D3EE"
                          stroke="#0B1626"
                          strokeWidth="2"
                        />
                        <text
                          y="4"
                          textAnchor="middle"
                          fill="#04222B"
                          fontSize="11"
                          fontWeight="800"
                        >
                          {stopInfo.stopNumber}
                        </text>
                      </g>
                    )}

                    <g transform="translate(0, 26)">
                      <rect
                        x="-52"
                        y="0"
                        width="104"
                        height="34"
                        rx="7"
                        fill="#0E2238"
                        stroke="#24406B"
                      />
                      <text
                        y="14"
                        textAnchor="middle"
                        fill="#E6F1FF"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {node.name}
                      </text>
                      <text
                        y="27"
                        textAnchor="middle"
                        fill="#8FA9C7"
                        fontSize="10"
                      >
                        {node.bins.length} bins · Max {node.maxFill}%
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Assigned Collector Marker on Map */}
              {workers
                .filter((w) => BLOCK_COORDS[w.currentBlock])
                .map((worker, idx) => {
                  const base = BLOCK_COORDS[worker.currentBlock];
                  const offsetX = idx === 0 ? -34 : 34;
                  const offsetY = -26;
                  return (
                    <g
                      key={worker.id}
                      transform={`translate(${base.x + offsetX}, ${base.y + offsetY})`}
                    >
                      <rect
                        x="-26"
                        y="-12"
                        width="52"
                        height="22"
                        rx="11"
                        fill={worker.color}
                        stroke="#0B1626"
                        strokeWidth="2"
                      />
                      <text
                        y="3"
                        textAnchor="middle"
                        fill="#04222B"
                        fontSize="10"
                        fontWeight="800"
                      >
                        {worker.id}
                      </text>
                    </g>
                  );
                })}
            </svg>

            {/* Clicked Block Quick Inspector Drawer */}
            {focusedBlock && (
              <div className="map-inspector-bar">
                <div>
                  <strong>{focusedBlock}</strong> —{" "}
                  <span>
                    {blockNodes.find((n) => n.name === focusedBlock)?.area}
                  </span>
                </div>
                <div className="inspector-bins">
                  {blockNodes.find((n) => n.name === focusedBlock)?.bins.length >
                  0 ? (
                    blockNodes
                      .find((n) => n.name === focusedBlock)
                      ?.bins.map((b) => (
                        <span
                          key={b.id}
                          className={`inspector-bin-chip ${
                            b.status === "needs_collection"
                              ? "red"
                              : Number(b.battery_percent ?? 100) < 15
                              ? "orange"
                              : "green"
                          }`}
                        >
                          {b.bin_code || b.bin_id || `BIN-${b.id}`}: Fill{" "}
                          {b.fill_percent ?? 0}% · Bat {b.battery_percent ?? 0}%
                        </span>
                      ))
                  ) : (
                    <span>No bins registered in this block.</span>
                  )}
                </div>
                <button type="button" onClick={() => setFocusedBlock(null)}>
                  Close
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Collector / Pickup Worker Tracking (F4) */}
        <div className="ops-panel workers-panel">
          <div className="ops-panel-header">
            <div>
              <h3>Live Collector Tracking</h3>
              <p>Pickup worker assignment & route progress</p>
            </div>
            <span className="live-indicator">
              <i className="fa-solid fa-satellite-dish"></i> TRACKING
            </span>
          </div>

          {workers.length > 0 ? (
            <div className="worker-cards-list">
              {workers.map((worker) => (
                <div className="worker-card" key={worker.id}>
                  <div className="worker-card-top">
                    <div className="worker-identity">
                      <div
                        className="worker-avatar"
                        style={{
                          borderColor: worker.color,
                          color: worker.color
                        }}
                      >
                        <i className="fa-solid fa-truck"></i>
                      </div>
                      <div>
                        <h4>{worker.name}</h4>
                        <span>{worker.assignedRoute}</span>
                      </div>
                    </div>
                    <span className="worker-status-pill on-route">On Route</span>
                  </div>

                  <div className="worker-progress-section">
                    <div className="worker-progress-labels">
                      <span>Route Progress</span>
                      <strong>{worker.progress}%</strong>
                    </div>
                    <div className="worker-progress-track">
                      <div
                        className="worker-progress-fill"
                        style={{
                          width: `${worker.progress}%`,
                          backgroundColor: worker.color
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="worker-card-footer">
                    <span>
                      <i className="fa-solid fa-location-dot"></i> Location:{" "}
                      <strong>{worker.currentBlock}</strong>
                    </span>
                    <span>
                      Next Stop: <strong>{worker.nextStop}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state-text">
              No active collectors tracked. Assign a route below to begin tracking.
            </p>
          )}
        </div>
      </section>

      {/* Middle Row: Recommended Route + Assign (F3) & Collection List Grouped by Block (Spec #3 & #4) */}
      <section className="route-and-list-grid">
        {/* 4. Recommended Collection Route & Assignment */}
        <div className="ops-panel">
          <div className="ops-panel-header">
            <div>
              <h3>Recommended Collection Route</h3>
              <p>
                Stop sequence from Central Depot ({totalRouteDistance} km total)
              </p>
            </div>
            <i className="fa-solid fa-map-location-dot panel-accent-icon"></i>
          </div>

          {/* Route Assignment Bar (F3) */}
          <form className="route-assign-bar" onSubmit={handleAssignRoute}>
            <input
              type="text"
              placeholder="Enter collector / driver name..."
              value={assignDriverName}
              onChange={(e) => setAssignDriverName(e.target.value)}
            />
            <button
              type="submit"
              className="primary-cyan-btn"
              disabled={routeStops.length === 0 || !assignDriverName.trim()}
            >
              <i className="fa-solid fa-paper-plane"></i> Assign Route
            </button>
          </form>

          {routeAssignedTo && (
            <div className="assigned-note">
              <i className="fa-solid fa-circle-check"></i> Route assigned to{" "}
              <strong>{routeAssignedTo}</strong>
            </div>
          )}

          {routeStops.length > 0 ? (
            <div className="route-stops-timeline">
              <div className="route-stop-item depot">
                <div className="stop-badge depot">HQ</div>
                <div className="stop-details">
                  <h4>Start: Central Depot</h4>
                  <span>Starting point for route planning</span>
                </div>
              </div>

              {routeStops.map((stop) => (
                <div className="route-stop-item" key={stop.stopNumber}>
                  <div className="stop-badge">{stop.stopNumber}</div>
                  <div className="stop-details">
                    <div className="stop-title-row">
                      <h4>{stop.block}</h4>
                      <span className="stop-bin-count">
                        {stop.bins.length} bin(s)
                      </span>
                    </div>
                    <div className="stop-bin-chips">
                      {stop.bins.map((b, i) => (
                        <span key={b.id ?? i} className="mini-bin-tag">
                          {b.bin_code || b.bin_id || `BIN-${b.id}`} (
                          {b.fill_percent ?? 0}%)
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state-text">
              No route stops generated. No bins currently need collection.
            </p>
          )}
        </div>

        {/* 3. Collection List Grouped by Block */}
        <div className="ops-panel">
          <div className="ops-panel-header">
            <div>
              <h3>Collection List by Block</h3>
              <p>Bins currently requiring collection</p>
            </div>
            <span className="count-tag">{pendingBins.length} Pending</span>
          </div>

          {groupedCollectionList.length > 0 ? (
            <div className="grouped-blocks-list">
              {groupedCollectionList.map(([blockName, blockBins]) => (
                <div className="block-group-card" key={blockName}>
                  <div className="block-group-header">
                    <h4>
                      <i className="fa-solid fa-building"></i> {blockName}
                    </h4>
                    <span>{blockBins.length} bin(s)</span>
                  </div>
                  <div className="block-group-bins">
                    {blockBins.map((bin, idx) => {
                      const fill = Number(bin.fill_percent || 0);
                      return (
                        <div className="block-bin-row" key={bin.id ?? idx}>
                          <span className="bin-code-label">
                            {bin.bin_code || bin.bin_id || `BIN-${bin.id}`}
                          </span>
                          <div className="block-bin-bar-wrap">
                            <div className="block-bin-track">
                              <div
                                className="block-bin-fill"
                                style={{
                                  width: `${Math.min(100, Math.max(0, fill))}%`
                                }}
                              ></div>
                            </div>
                            <strong>{fill}%</strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state-text">
              No bins require waste collection right now.
            </p>
          )}
        </div>
      </section>

      {/* Bottom Row: Active Alerts Table (Spec #2) + Pickup Confirmation & History (Spec #5 & #6) */}
      <section className="alerts-bottom-grid">
        {/* 2. Active Alerts Table */}
        <div className="ops-panel">
          <div className="ops-panel-header">
            <div>
              <h3>Active Alerts</h3>
              <p>Unresolved overflow and low-battery alerts</p>
            </div>
            <span className="count-tag red">{openAlerts.length} Open</span>
          </div>

          <div className="ops-table-wrapper">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Bin ID</th>
                  <th>Alert Type</th>
                  <th>Reading</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {openAlerts.length > 0 ? (
                  openAlerts.map((alert, idx) => {
                    const label = formatAlertType(
                      alert.type || alert.alert_type
                    );
                    const isOverflow = label === "Overflow";
                    return (
                      <tr key={alert.id ?? idx}>
                        <td className="cyan-id">{getAlertBinLabel(alert)}</td>
                        <td>
                          <span
                            className={`alert-type-pill ${
                              isOverflow ? "red" : "orange"
                            }`}
                          >
                            <i
                              className={`fa-solid ${
                                isOverflow
                                  ? "fa-trash-can"
                                  : "fa-battery-quarter"
                              }`}
                            ></i>
                            {label}
                          </span>
                        </td>
                        <td>
                          <strong>{alert.reading_value ?? "-"}</strong>
                        </td>
                        <td>
                          {alert.created_at
                            ? new Date(alert.created_at).toLocaleString()
                            : alert.time || "-"}
                        </td>
                        <td>
                          <span className="open-status-pill">
                            <span className="pulse-dot"></span> Open
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-table-cell">
                      {loading ? "Loading alerts..." : "No open alerts."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5. Collection Confirmation & 6. Collection History */}
        <div className="ops-panel">
          <div className="ops-panel-header">
            <div>
              <h3>Confirm Pickup & History</h3>
              <p>Confirm collection to update bin status and resolve overflow alert</p>
            </div>
            <i className="fa-solid fa-clipboard-check panel-accent-icon"></i>
          </div>

          <form className="confirm-pickup-form" onSubmit={handleConfirmPickup}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="confirm-bin">Select Collected Bin</label>
                <select
                  id="confirm-bin"
                  value={confirmBinId}
                  onChange={(e) => setConfirmBinId(e.target.value)}
                  disabled={pendingBins.length === 0}
                >
                  {pendingBins.length > 0 ? (
                    pendingBins.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bin_code || b.bin_id || `BIN-${b.id}`} —{" "}
                        {b.block || b.location} ({b.fill_percent ?? 0}%)
                      </option>
                    ))
                  ) : (
                    <option value="">No pending bins</option>
                  )}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="driver-name">Driver Name</label>
                <input
                  id="driver-name"
                  type="text"
                  placeholder="Enter driver name"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="primary-cyan-btn full-width"
              disabled={
                submitting || pendingBins.length === 0 || !driverName.trim()
              }
            >
              <i className="fa-solid fa-check-double"></i>
              {submitting ? "Confirming..." : "Confirm Pickup"}
            </button>
          </form>

          <div className="history-sub-header">
            <h4>Collection History</h4>
            <span>{history.length} completed</span>
          </div>

          <div className="ops-table-wrapper">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Bin ID</th>
                  <th>Driver Name</th>
                  <th>Collection Date / Time</th>
                </tr>
              </thead>
              <tbody>
                {history.length > 0 ? (
                  history.map((item, idx) => (
                    <tr key={item.id ?? idx}>
                      <td className="cyan-id">{item.bin_code}</td>
                      <td>{item.driver_name}</td>
                      <td>{item.collected_at}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="empty-table-cell">
                      No collection history available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AlertsCollection;