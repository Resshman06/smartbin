import { useEffect, useMemo, useState } from "react";
import { mockAlerts, mockBins, mockCollections, mockReadings } from "../data/dashboardData";
import "./AlertsCollection.css";

const API_BASE_URL = "http://localhost/smartbin/backendStuff/public";

// Real coordinates from dashboardData.js / .env.example
const DEPOT_COORD = { lat: 3.0738, lng: 101.6065, label: "Central Depot" };

const BLOCK_LAT_LNG = {
  "Block A": { lat: 3.0738, lng: 101.6065 },
  "Block B": { lat: 3.0745, lng: 101.6072 },
  "Block C": { lat: 3.0752, lng: 101.6058 },
  "Block D": { lat: 3.0729, lng: 101.6080 },
  "Block E": { lat: 3.0760, lng: 101.6075 },
  "Block F": { lat: 3.0718, lng: 101.6050 },
  "Block G": { lat: 3.0770, lng: 101.6060 },
  "Block H": { lat: 3.0708, lng: 101.6070 },
  "Block I": { lat: 3.0755, lng: 101.6090 },
  "Block J": { lat: 3.0720, lng: 101.6095 }
};

// Map bounding box encompassing Depot + all 10 blocks (Block A - Block J)
const MAP_BOUNDS = {
  minLat: 3.0698,
  maxLat: 3.0780,
  minLng: 101.6040,
  maxLng: 101.6105
};

function latLngToPercent(lat, lng) {
  const x = ((lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)) * 100;
  const y = ((MAP_BOUNDS.maxLat - lat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)) * 100;
  return {
    left: `${Math.min(94, Math.max(6, x))}%`,
    top: `${Math.min(92, Math.max(8, y))}%`
  };
}

// Haversine helper matching backend RouteService::haversine()
function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Nearest-neighbor route builder matching backend RouteService::build()
function buildRouteFromBins(binList) {
  const pending = binList.filter((b) => b.status === "needs_collection");
  const grouped = {};

  pending.forEach((b) => {
    const blockName = b.block_name || b.block || b.location || "Block A";
    const fallbackCoord = BLOCK_LAT_LNG[blockName] || DEPOT_COORD;
    if (!grouped[blockName]) {
      grouped[blockName] = {
        block: blockName,
        latitude: Number(b.latitude ?? fallbackCoord.lat),
        longitude: Number(b.longitude ?? fallbackCoord.lng),
        bins: []
      };
    }
    grouped[blockName].bins.push(b);
  });

  const unvisited = Object.values(grouped);
  const orderedStops = [];
  let curLat = DEPOT_COORD.lat;
  let curLng = DEPOT_COORD.lng;
  let totalDistance = 0;

  while (unvisited.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;

    unvisited.forEach((candidate, idx) => {
      const dist = haversineKm(curLat, curLng, candidate.latitude, candidate.longitude);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    const [nextStop] = unvisited.splice(bestIdx, 1);
    totalDistance += bestDist;
    curLat = nextStop.latitude;
    curLng = nextStop.longitude;

    orderedStops.push({
      stop_number: orderedStops.length + 1,
      block: nextStop.block,
      bins: nextStop.bins,
      distance_km: Number(bestDist.toFixed(2))
    });
  }

  return {
    total_distance_km: Number(totalDistance.toFixed(2)),
    total_stops: orderedStops.length,
    stops: orderedStops
  };
}

function AlertsCollection() {
  const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

  // Data State
  const [bins, setBins] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [routeData, setRouteData] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  // Bin Directory Search & Filters (Moved from BinManagement.jsx)
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBlock, setSelectedBlock] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Bin Details & Location History Modal State
  const [selectedBinDetail, setSelectedBinDetail] = useState(null);
  const [detailReadings, setDetailReadings] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  // Live Collector Tracking View Mode ("map" | "list")
  const [collectorViewMode, setCollectorViewMode] = useState("map");
  const [highlightedWorkerId, setHighlightedWorkerId] = useState(null);

  // Route Assignment State (F3)
  const [assignDriverName, setAssignDriverName] = useState("");
  const [routeAssignedTo, setRouteAssignedTo] = useState("");

  // Collection Confirmation Form State
  const [confirmBinId, setConfirmBinId] = useState("");
  const [driverName, setDriverName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      if (USE_MOCK) {
        setBins(mockBins);
        setAlerts(mockAlerts);
        setRouteData(buildRouteFromBins(mockBins));
        setHistory(mockCollections);

        const initialRoute = buildRouteFromBins(mockBins);
        const firstStop = initialRoute.stops[0]?.block || "Block A";
        setWorkers([
          {
            id: "COL-01",
            name: mockCollections[0]?.driver_name || "John",
            assignedRoute: `Optimized (${initialRoute.total_stops} stops)`,
            currentBlock: "Block A",
            nextStop: firstStop,
            lat: BLOCK_LAT_LNG["Block A"].lat,
            lng: BLOCK_LAT_LNG["Block A"].lng,
            progress: 40,
            color: "#22D3EE"
          },
          {
            id: "COL-02",
            name: mockCollections[1]?.driver_name || "David",
            assignedRoute: "South Loop Patrol",
            currentBlock: "Block F",
            nextStop: "Block H",
            lat: BLOCK_LAT_LNG["Block F"].lat,
            lng: BLOCK_LAT_LNG["Block F"].lng,
            progress: 70,
            color: "#FFA94D"
          }
        ]);
        return;
      }

      // Live Backend Mode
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

      setAlerts(alertList);
      setBins(binList);
      setRouteData(routeResult.data || routeResult);
    } catch (err) {
      console.error("Alerts & Collection API Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [USE_MOCK]);

  // Open Bin Details & History Modal (GET /api/v1/bins/{id} or mockReadings + history)
  const handleOpenBinDetails = async (bin) => {
    setSelectedBinDetail(bin);
    setDetailReadings([]);

    if (USE_MOCK) {
      const readingsForBin = mockReadings.filter(
        (r) => String(r.bin_id) === String(bin.id)
      );
      setDetailReadings(readingsForBin);
      return;
    }

    try {
      setDetailLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/v1/bins/${bin.id}`);
      if (res.ok) {
        const json = await res.json();
        const detail = json.data || json;
        setSelectedBinDetail((prev) => ({ ...prev, ...detail }));
        setDetailReadings(detail.recent_readings || []);
      }
    } catch (err) {
      console.error("Error loading bin details:", err);
    } finally {
      setDetailLoading(false);
    }
  };

  // Build Location & Relocation History for Selected Bin
  const selectedBinLocationHistory = useMemo(() => {
    if (!selectedBinDetail) return [];
    const currentBlock =
      selectedBinDetail.block_name ||
      selectedBinDetail.block ||
      selectedBinDetail.location ||
      "Block A";
    const lat = Number(
      selectedBinDetail.latitude ?? BLOCK_LAT_LNG[currentBlock]?.lat ?? DEPOT_COORD.lat
    ).toFixed(4);
    const lng = Number(
      selectedBinDetail.longitude ?? BLOCK_LAT_LNG[currentBlock]?.lng ?? DEPOT_COORD.lng
    ).toFixed(4);

    const entries = [
      {
        id: "loc-current",
        event: "Active Deployment",
        location: `${currentBlock} (${lat}, ${lng})`,
        timestamp: selectedBinDetail.last_reading_at || "Current",
        isCurrent: true
      }
    ];

    if (Array.isArray(selectedBinDetail.location_history)) {
      selectedBinDetail.location_history.forEach((item, idx) => {
        entries.push({
          id: `loc-hist-${idx}`,
          event: item.event || "Relocated",
          location: item.location || `${item.block_name} (${item.latitude}, ${item.longitude})`,
          timestamp: item.changed_at || item.timestamp || "-",
          isCurrent: false
        });
      });
    } else {
      entries.push({
        id: "loc-commissioned",
        event: "Initial Commissioning",
        location: `Central Depot → ${currentBlock} (${lat}, ${lng})`,
        timestamp: "2026-11-15 08:00:00",
        isCurrent: false
      });
    }

    return entries;
  }, [selectedBinDetail]);

  // Collection History for Selected Bin
  const selectedBinCollections = useMemo(() => {
    if (!selectedBinDetail) return [];
    return history.filter(
      (h) =>
        String(h.bin_id) === String(selectedBinDetail.id) ||
        (h.bin_code && h.bin_code === selectedBinDetail.bin_code)
    );
  }, [selectedBinDetail, history]);

  // Helper: Check if an alert is unresolved
  const isAlertOpen = (alert) => {
    if (typeof alert.is_resolved === "boolean") return !alert.is_resolved;
    return !alert.resolved;
  };

  // Derived Metrics for Summary Cards
  const openAlerts = useMemo(() => alerts.filter(isAlertOpen), [alerts]);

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

  useEffect(() => {
    if (
      pendingBins.length > 0 &&
      !pendingBins.some((b) => String(b.id) === String(confirmBinId))
    ) {
      setConfirmBinId(String(pendingBins[0].id));
    } else if (pendingBins.length === 0) {
      setConfirmBinId("");
    }
  }, [pendingBins, confirmBinId]);

  // Unique Blocks & Filtered Bins for the Embedded Bin Directory
  const blocks = useMemo(() => {
    return [
      ...new Set(bins.map((bin) => bin.block_name || bin.block || bin.location).filter(Boolean))
    ].sort();
  }, [bins]);

  const filteredBins = useMemo(() => {
    return bins.filter((bin) => {
      const binCode = String(bin.bin_code || bin.bin_id || "").toLowerCase();
      const block = bin.block_name || bin.block || bin.location || "";
      const status = bin.status || "";

      const matchesSearch = binCode.includes(searchTerm.toLowerCase());
      const matchesBlock = selectedBlock === "all" || block === selectedBlock;
      const matchesStatus = selectedStatus === "all" || status === selectedStatus;
      return matchesSearch && matchesBlock && matchesStatus;
    });
  }, [bins, searchTerm, selectedBlock, selectedStatus]);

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

  // Group Bins Needing Collection by Block
  const groupedCollectionList = useMemo(() => {
    const groups = {};
    pendingBins.forEach((bin) => {
      const block = bin.block_name || bin.block || bin.location || "Unassigned Block";
      if (!groups[block]) groups[block] = [];
      groups[block].push(bin);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [pendingBins]);

  // Normalize Route Stops
  const routeStops = useMemo(() => {
    if (!routeData) return [];
    const rawStops = routeData.stops || routeData.route || [];
    return rawStops.map((stop, index) => {
      const blockName =
        stop.block || stop.block_name || stop.location || `Block ${String.fromCharCode(65 + index)}`;
      const stopBins =
        stop.bins ||
        pendingBins.filter((b) => (b.block_name || b.block || b.location) === blockName);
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

  // Unique Block Pins for the Live Collector Map (Encompassing all bins)
  const allMapBlockPins = useMemo(() => {
    const mapByBlock = {};
    bins.forEach((b) => {
      const blk = b.block_name || b.block || b.location;
      if (!blk) return;
      const fallback = BLOCK_LAT_LNG[blk] || DEPOT_COORD;
      if (!mapByBlock[blk]) {
        mapByBlock[blk] = {
          block: blk,
          lat: Number(b.latitude ?? fallback.lat),
          lng: Number(b.longitude ?? fallback.lng),
          bins: []
        };
      }
      mapByBlock[blk].bins.push(b);
    });
    return Object.values(mapByBlock);
  }, [bins]);

  // Assign Route Handler (F3)
  const handleAssignRoute = (e) => {
    e.preventDefault();
    const trimmed = assignDriverName.trim();
    if (!trimmed || routeStops.length === 0) return;

    const firstStop = routeStops[0].block;
    const firstCoord = BLOCK_LAT_LNG[firstStop] || DEPOT_COORD;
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
                nextStop: firstStop
              }
            : w
        );
      }
      return [
        ...prev,
        {
          id: `COL-0${prev.length + 1}`,
          name: trimmed,
          assignedRoute: `Optimized (${routeStops.length} stops)`,
          currentBlock: "Depot",
          nextStop: firstStop,
          lat: DEPOT_COORD.lat,
          lng: DEPOT_COORD.lng,
          progress: 0,
          color: "#22D3EE"
        }
      ];
    });

    setStatusMessage(
      `Route (${routeStops.length} stops, ${totalRouteDistance} km) assigned to ${trimmed}.`
    );
  };

  // View Live Location Action from Collector Card -> Switches to Map & Highlights Worker
  const handleViewLiveLocation = (worker) => {
    setHighlightedWorkerId(worker.id);
    setCollectorViewMode("map");
  };

  // Confirm Pickup Handler
  const handleConfirmPickup = async (e) => {
    e.preventDefault();
    if (!confirmBinId || !driverName.trim()) return;

    const targetBin = bins.find((b) => String(b.id) === String(confirmBinId));
    if (!targetBin) return;

    setSubmitting(true);
    setError("");
    setStatusMessage("");

    try {
      const binLabel =
        targetBin.bin_code || targetBin.bin_id || `BIN-${targetBin.id}`;

      if (USE_MOCK) {
        const updatedBins = bins.map((b) =>
          String(b.id) === String(targetBin.id)
            ? { ...b, fill_percent: 0, status: "ok" }
            : b
        );
        setBins(updatedBins);

        setAlerts((prev) =>
          prev.map((a) =>
            (String(a.bin_id) === String(targetBin.id) ||
              a.bin_code === targetBin.bin_code) &&
            String(a.type || a.alert_type || "").toLowerCase().includes("overflow")
              ? { ...a, is_resolved: true, resolved: 1 }
              : a
          )
        );

        setRouteData(buildRouteFromBins(updatedBins));

        setHistory((prev) => [
          {
            id: Date.now(),
            bin_id: targetBin.id,
            bin_code: binLabel,
            driver_name: driverName.trim(),
            fill_before: targetBin.fill_percent ?? 0,
            collected_at: new Date().toLocaleString()
          },
          ...prev
        ]);

        const targetBlock = targetBin.block_name || targetBin.block;
        const targetCoord = BLOCK_LAT_LNG[targetBlock];
        setWorkers((prev) =>
          prev.map((w) =>
            w.name.toLowerCase() === driverName.trim().toLowerCase()
              ? {
                  ...w,
                  currentBlock: targetBlock || w.currentBlock,
                  lat: targetCoord?.lat ?? w.lat,
                  lng: targetCoord?.lng ?? w.lng,
                  progress: Math.min(100, w.progress + 25)
                }
              : w
          )
        );

        setStatusMessage(
          `Pickup confirmed for ${binLabel} by ${driverName.trim()}. Overflow alert resolved.`
        );
        return;
      }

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

      setHistory((prev) => [
        {
          id: result.data?.id ?? Date.now(),
          bin_id: targetBin.id,
          bin_code: binLabel,
          driver_name: driverName.trim(),
          collected_at: new Date().toLocaleString()
        },
        ...prev
      ]);

      await loadData();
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

  // Helpers for Alerts & History
  const resolveBinCode = (record) => {
    if (record.bin_code) return record.bin_code;
    const found = bins.find((b) => String(b.id) === String(record.bin_id));
    return found
      ? found.bin_code || found.bin_id || `BIN-${found.id}`
      : `BIN-${record.bin_id}`;
  };

  const resolveAlertReading = (alert) => {
    if (alert.reading_value) return alert.reading_value;
    const matchedBin = bins.find(
      (b) =>
        String(b.id) === String(alert.bin_id) ||
        (b.bin_code && b.bin_code === alert.bin_code)
    );
    const isBattery = String(alert.type || alert.alert_type || "")
      .toLowerCase()
      .includes("battery");
    if (matchedBin) {
      return isBattery
        ? `${matchedBin.battery_percent}%`
        : `${matchedBin.fill_percent}%`;
    }
    const percentMatch = String(alert.message || "").match(/(\d+%)/);
    return percentMatch ? percentMatch[1] : "-";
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
      description: "Bins at or above 80% fill",
      icon: "fa-trash-can-arrow-up",
      color: "red"
    },
    {
      title: "Low-Battery Alerts",
      value: lowBatteryCount,
      description: "Sensors below 15% battery",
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

  // OpenStreetMap embed URL centered over all bins (Bandar Sunway area)
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${MAP_BOUNDS.minLng}%2C${MAP_BOUNDS.minLat}%2C${MAP_BOUNDS.maxLng}%2C${MAP_BOUNDS.maxLat}&layer=mapnik`;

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
            <p>Bin directory, live collector map tracking, and pickup confirmations</p>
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

      {/* Centerpiece: Live Collector Map (Larger Left) + Bin Directory (Right) */}
      <section className="operations-split-grid">
        {/* Left (Larger): Live Collector Tracking */}
        <div className="ops-panel workers-panel">
          <div className="ops-panel-header">
            <div>
              <h3>Live Collector Tracking</h3>
              <p>Real-time area map covering all bins & collector positions</p>
            </div>

            <div className="collector-view-toggle">
              <button
                type="button"
                className={collectorViewMode === "map" ? "active" : ""}
                onClick={() => setCollectorViewMode("map")}
              >
                <i className="fa-solid fa-map"></i> Map View
              </button>
              <button
                type="button"
                className={collectorViewMode === "list" ? "active" : ""}
                onClick={() => setCollectorViewMode("list")}
              >
                <i className="fa-solid fa-list"></i> List View
              </button>
            </div>
          </div>

          {collectorViewMode === "map" ? (
            <div className="real-map-wrapper">
              <div className="osm-map-frame">
                <iframe
                  title="Live Collector & Bin Area Map"
                  src={osmEmbedUrl}
                  className="osm-dark-iframe"
                  loading="lazy"
                />

                <div className="map-pins-overlay">
                  {/* Central Depot Marker */}
                  <div
                    className="geo-pin depot-pin"
                    style={latLngToPercent(DEPOT_COORD.lat, DEPOT_COORD.lng)}
                    title={`Central Depot (${DEPOT_COORD.lat}, ${DEPOT_COORD.lng})`}
                  >
                    <i className="fa-solid fa-warehouse"></i>
                    <span>Depot</span>
                  </div>

                  {/* All Block Bin Pins */}
                  {allMapBlockPins.map((pin) => {
                    const hasOverflow = pin.bins.some(
                      (b) => b.status === "needs_collection"
                    );
                    const hasFault = pin.bins.some((b) => b.status === "fault");
                    const hasLowBat = pin.bins.some(
                      (b) => Number(b.battery_percent ?? 100) < 15
                    );
                    const pinClass = hasOverflow
                      ? "red"
                      : hasFault || hasLowBat
                      ? "orange"
                      : "green";

                    return (
                      <div
                        key={pin.block}
                        className={`geo-pin bin-pin ${pinClass}`}
                        style={latLngToPercent(pin.lat, pin.lng)}
                        title={`${pin.block}: ${pin.bins
                          .map((b) => `${b.bin_code} (${b.fill_percent}%)`)
                          .join(", ")}`}
                        onClick={() => {
                          if (pin.bins[0]) handleOpenBinDetails(pin.bins[0]);
                        }}
                      >
                        <span className="geo-pin-dot"></span>
                        <span className="geo-pin-label">{pin.block}</span>
                      </div>
                    );
                  })}

                  {/* Live Collector Markers */}
                  {workers.map((worker) => {
                    const isHighlighted = highlightedWorkerId === worker.id;
                    return (
                      <div
                        key={worker.id}
                        className={`geo-pin collector-pin ${
                          isHighlighted ? "highlighted" : ""
                        }`}
                        style={{
                          ...latLngToPercent(worker.lat, worker.lng),
                          borderColor: worker.color
                        }}
                        title={`${worker.name} — At ${worker.currentBlock} (Next: ${worker.nextStop})`}
                      >
                        <i
                          className="fa-solid fa-truck-fast"
                          style={{ color: worker.color }}
                        ></i>
                        <span>{worker.name}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="geo-map-legend">
                  <span>
                    <i className="legend-dot-sm cyan"></i> Collector
                  </span>
                  <span>
                    <i className="legend-dot-sm red"></i> Overflow
                  </span>
                  <span>
                    <i className="legend-dot-sm orange"></i> Fault / Low Bat
                  </span>
                  <span>
                    <i className="legend-dot-sm green"></i> OK
                  </span>
                </div>
              </div>

              <div className="map-collector-strip">
                {workers.length > 0 ? (
                  workers.map((w) => (
                    <div
                      key={w.id}
                      className={`mini-collector-chip ${
                        highlightedWorkerId === w.id ? "active" : ""
                      }`}
                      onClick={() => setHighlightedWorkerId(w.id)}
                    >
                      <span
                        className="chip-dot"
                        style={{ backgroundColor: w.color }}
                      ></span>
                      <strong>{w.name}</strong>
                      <span>
                        @ {w.currentBlock} → {w.nextStop} ({w.progress}%)
                      </span>
                    </div>
                  ))
                ) : (
                  <span className="empty-strip-text">
                    No active collectors. Assign a route below to track live.
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="worker-cards-list">
              {workers.length > 0 ? (
                workers.map((worker) => (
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
                        Next: <strong>{worker.nextStop}</strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      className="view-live-loc-btn"
                      onClick={() => handleViewLiveLocation(worker)}
                    >
                      <i className="fa-solid fa-location-crosshairs"></i> View Live Location
                    </button>
                  </div>
                ))
              ) : (
                <p className="empty-state-text">
                  No active collectors tracked. Assign a route below to begin tracking.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right (Compact): Bin Information Directory */}
        <div className="ops-panel bin-directory-panel">
          <div className="ops-panel-header">
            <div>
              <h3>Bin Information Directory</h3>
              <p>Search, filter, and inspect bin telemetry & history</p>
            </div>
            <span className="count-tag">{filteredBins.length} Bins</span>
          </div>

          <div className="dir-filter-area">
            <div className="dir-search-box">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                placeholder="Search Bin ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="dir-filter-select">
              <i className="fa-solid fa-location-dot"></i>
              <select
                value={selectedBlock}
                onChange={(e) => setSelectedBlock(e.target.value)}
              >
                <option value="all">All Blocks</option>
                {blocks.map((block) => (
                  <option value={block} key={block}>
                    {block}
                  </option>
                ))}
              </select>
            </div>

            <div className="dir-filter-select">
              <i className="fa-solid fa-filter"></i>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="ok">OK</option>
                <option value="needs_collection">Needs Collection</option>
                <option value="fault">Fault</option>
              </select>
            </div>

            <button
              type="button"
              className="dir-reset-btn"
              onClick={() => {
                setSearchTerm("");
                setSelectedBlock("all");
                setSelectedStatus("all");
              }}
            >
              <i className="fa-solid fa-rotate-left"></i> Reset
            </button>
          </div>

          <div className="ops-table-wrapper dir-table-scroll">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Bin ID</th>
                  <th>Block</th>
                  <th>Fill</th>
                  <th>Battery</th>
                  <th>Status</th>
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
                        <td className="cyan-id">
                          {bin.bin_code || bin.bin_id || `Bin ${index + 1}`}
                        </td>
                        <td>{bin.block_name || bin.block || bin.location || "-"}</td>
                        <td>
                          <strong>{fill}%</strong>
                        </td>
                        <td>
                          <div className="dir-battery-cell">
                            <i
                              className={`fa-solid ${
                                battery < 15
                                  ? "fa-battery-quarter battery-low"
                                  : "fa-battery-full battery-normal"
                              }`}
                            ></i>
                            <span>{battery}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`dir-status-badge ${bin.status || "unknown"}`}>
                            <span className="dir-status-dot"></span>
                            {getStatusLabel(bin.status)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="dir-view-btn"
                            onClick={() => handleOpenBinDetails(bin)}
                          >
                            Details <i className="fa-solid fa-arrow-right"></i>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" className="empty-table-cell">
                      {loading
                        ? "Loading bins..."
                        : "No bins found matching your search."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Middle Row: Recommended Route + Assign & Collection List Grouped by Block */}
      <section className="route-and-list-grid">
        {/* Recommended Collection Route & Assignment */}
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
                  <span>3.0738, 101.6065</span>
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

        {/* Collection List Grouped by Block */}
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

      {/* Bottom Row: Active Alerts Table + Pickup Confirmation & History */}
      <section className="alerts-bottom-grid">
        {/* Active Alerts Table */}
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
                        <td className="cyan-id">{resolveBinCode(alert)}</td>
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
                          <strong>{resolveAlertReading(alert)}</strong>
                        </td>
                        <td>{alert.created_at || alert.time || "-"}</td>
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

        {/* Collection Confirmation & Collection History */}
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
                        {b.block_name || b.block || b.location} (
                        {b.fill_percent ?? 0}%)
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
                      <td className="cyan-id">{resolveBinCode(item)}</td>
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

      {/* Bin Details & History Modal (Telemetry, Sensor Readings, Collections & Location Changes) */}
      {selectedBinDetail && (
        <div
          className="bin-modal-backdrop"
          onClick={() => setSelectedBinDetail(null)}
        >
          <div
            className="bin-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bin-modal-header">
              <div>
                <h3>
                  Bin Details —{" "}
                  <span className="cyan-id">
                    {selectedBinDetail.bin_code ||
                      selectedBinDetail.bin_id ||
                      `BIN-${selectedBinDetail.id}`}
                  </span>
                </h3>
                <p>
                  {selectedBinDetail.block_name ||
                    selectedBinDetail.block ||
                    selectedBinDetail.location}{" "}
                  · Sensor {selectedBinDetail.sensor_id || "N/A"}
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedBinDetail(null)}
              >
                ×
              </button>
            </div>

            {/* Current Telemetry Summary */}
            <div className="modal-stats-row">
              <div className="modal-stat-box">
                <span>Fill Percentage</span>
                <strong>{selectedBinDetail.fill_percent ?? 0}%</strong>
              </div>
              <div className="modal-stat-box">
                <span>Battery Level</span>
                <strong>{selectedBinDetail.battery_percent ?? 0}%</strong>
              </div>
              <div className="modal-stat-box">
                <span>Current Status</span>
                <strong>{getStatusLabel(selectedBinDetail.status)}</strong>
              </div>
              <div className="modal-stat-box">
                <span>GPS Coordinates</span>
                <strong>
                  {Number(selectedBinDetail.latitude ?? DEPOT_COORD.lat).toFixed(4)},{" "}
                  {Number(selectedBinDetail.longitude ?? DEPOT_COORD.lng).toFixed(4)}
                </strong>
              </div>
            </div>

            {/* Location & Relocation History */}
            <div className="modal-section">
              <h4>
                <i className="fa-solid fa-location-dot"></i> Location & Deployment History
              </h4>
              <div className="location-history-list">
                {selectedBinLocationHistory.map((loc) => (
                  <div className="location-history-item" key={loc.id}>
                    <div>
                      <strong>{loc.event}</strong>
                      <p>{loc.location}</p>
                    </div>
                    <span className={`loc-badge ${loc.isCurrent ? "current" : ""}`}>
                      {loc.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Sensor Readings History */}
            <div className="modal-section">
              <h4>
                <i className="fa-solid fa-wave-square"></i> Recent Sensor Readings
              </h4>
              {detailLoading ? (
                <p className="empty-state-text">Loading sensor readings...</p>
              ) : detailReadings.length > 0 ? (
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th>Recorded At</th>
                      <th>Distance (cm)</th>
                      <th>Fill %</th>
                      <th>Battery %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailReadings.map((r, i) => (
                      <tr key={r.id ?? i}>
                        <td>{r.recorded_at}</td>
                        <td>{r.distance_cm} cm</td>
                        <td>{r.fill_percent}%</td>
                        <td>{r.battery_percent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="empty-state-text">
                  No historical sensor readings recorded for this bin.
                </p>
              )}
            </div>

            {/* Past Collection History for This Bin */}
            <div className="modal-section">
              <h4>
                <i className="fa-solid fa-truck-ramp-box"></i> Bin Collection History
              </h4>
              {selectedBinCollections.length > 0 ? (
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th>Collector / Driver</th>
                      <th>Fill Before Pickup</th>
                      <th>Collected At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedBinCollections.map((c, i) => (
                      <tr key={c.id ?? i}>
                        <td>{c.driver_name}</td>
                        <td>{c.fill_before ? `${c.fill_before}%` : "-"}</td>
                        <td>{c.collected_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="empty-state-text">
                  No past pickups logged for this bin yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AlertsCollection;