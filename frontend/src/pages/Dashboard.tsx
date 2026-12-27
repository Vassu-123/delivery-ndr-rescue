
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Upload,
  BrainCircuit,
  ChartNoAxesCombined,
  ClipboardCheck,
  Search,
  Bell,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Truck,
  Menu,
  X,
  ArrowUpRight,
  Activity,
  Clock,
  Phone,
  CalendarCheck,
  Database,
} from "lucide-react";

import {
  getRecoveryRecords,
  getRecoveryStatus,
  subscribeToRecovery,
  updateRecoveryStatus,
  type RecoveryRecord,
  type RecoveryStatus,
} from "../services/recoveryService";
import { getShipments, subscribeToShipments } from "../services/shipmentService";
import { analyzeShipmentRisk } from "../services/aiAnalysisService";
import type { Shipment } from "../services/csvService";
import Analytics from "./Analytics";
import "./Dashboard.css";

interface NdrEvent {
  ndrId: string;
  awb: string;
  brand: string;
  reasonCode: string;
  courierRemark: string;
  attemptNo: number;
  attemptedAt: string;
  paymentMode: string;
  codAmount: number;
  preferredLanguage: string;
  city: string;
}

interface BreakdownItem {
  reason?: string;
  brand?: string;
  paymentMode?: string;
  total: number;
}

interface NdrSummary {
  totalEvents: number;
  reasonBreakdown: BreakdownItem[];
  brandBreakdown: BreakdownItem[];
  paymentBreakdown: BreakdownItem[];
}

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "NDR Records", icon: Package },
  { name: "Upload Data", icon: Upload },
  { name: "AI Analysis", icon: BrainCircuit },
  { name: "Recommendations", icon: ClipboardCheck },
  { name: "Rescue Tracking", icon: Truck },
  { name: "Analytics", icon: ChartNoAxesCombined },
];

const API_BASE_URL = "http://localhost:5000/api";

function Dashboard() {
  const navigate = useNavigate();

  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [shipments, setShipments] = useState<Shipment[]>(getShipments);
  const [recoveryRecords, setRecoveryRecords] =
    useState<RecoveryRecord[]>(getRecoveryRecords);

  // Actual NDR dataset from backend
  const [ndrEvents, setNdrEvents] = useState<NdrEvent[]>([]);
  const [ndrSummary, setNdrSummary] = useState<NdrSummary | null>(null);
  const [ndrLoading, setNdrLoading] = useState(true);
  const [ndrError, setNdrError] = useState("");

  useEffect(() => {
    const unsubscribeShipments = subscribeToShipments(() =>
      setShipments(getShipments())
    );

    const unsubscribeRecovery = subscribeToRecovery(() =>
      setRecoveryRecords(getRecoveryRecords())
    );

    return () => {
      unsubscribeShipments();
      unsubscribeRecovery();
    };
  }, []);

  // Fetch real NDR data and summary from MySQL backend
  useEffect(() => {
    let isMounted = true;

    const loadNdrData = async () => {
      try {
        setNdrLoading(true);
        setNdrError("");

        const [summaryResponse, eventsResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/ndr-events/summary`),
          fetch(`${API_BASE_URL}/ndr-events?page=1&limit=10`),
        ]);

        if (!summaryResponse.ok || !eventsResponse.ok) {
          throw new Error("Unable to fetch NDR data from backend.");
        }

        const summaryResult = await summaryResponse.json();
        const eventsResult = await eventsResponse.json();

        if (!summaryResult.success || !eventsResult.success) {
          throw new Error("Backend returned an unsuccessful response.");
        }

        if (isMounted) {
          setNdrSummary(summaryResult.data);
          setNdrEvents(eventsResult.data);
        }
      } catch (error) {
        console.error("NDR dashboard loading error:", error);

        if (isMounted) {
          setNdrError(
            error instanceof Error
              ? error.message
              : "Unable to load NDR dataset."
          );
        }
      } finally {
        if (isMounted) {
          setNdrLoading(false);
        }
      }
    };

    loadNdrData();

    return () => {
      isMounted = false;
    };
  }, []);

  const ndrShipments = useMemo(
    () => shipments.filter((shipment) => shipment.deliveryStatus === "NDR"),
    [shipments]
  );

  const recoveryStats = useMemo(() => {
    const statusCounts = {
      pending: 0,
      contacted: 0,
      rescheduled: 0,
      resolved: 0,
    };

    ndrShipments.forEach((shipment) => {
      const status = getRecoveryStatus(shipment.shipmentId, recoveryRecords);

      if (status === "Pending") statusCounts.pending += 1;
      if (status === "Contacted") statusCounts.contacted += 1;
      if (status === "Rescheduled") statusCounts.rescheduled += 1;
      if (status === "Resolved") statusCounts.resolved += 1;
    });

    return { total: ndrShipments.length, ...statusCounts };
  }, [ndrShipments, recoveryRecords]);

  const resolvedCount = recoveryStats.resolved;

  const deliveredCount = shipments.filter(
    (shipment) => shipment.deliveryStatus === "Delivered"
  ).length;

  const successRate = shipments.length
    ? (((deliveredCount + resolvedCount) / shipments.length) * 100).toFixed(1)
    : "0.0";

  const stats = [
    {
      title: "Total Shipments",
      value: shipments.length.toLocaleString("en-IN"),
      change: "Uploaded records",
      icon: Package,
      color: "blue",
    },
    {
      title: "Failed Deliveries",
      value: ndrShipments.length.toLocaleString("en-IN"),
      change: "Uploaded NDR cases",
      icon: AlertTriangle,
      color: "red",
    },
    {
      title: "Successfully Resolved",
      value: resolvedCount.toLocaleString("en-IN"),
      change: "Recovery cases closed",
      icon: CheckCircle2,
      color: "green",
    },
    {
      title: "Delivery Success Rate",
      value: `${successRate}%`,
      change: "Delivered + resolved",
      icon: TrendingUp,
      color: "purple",
    },
  ];

  const recoveryCards = [
    { title: "Total Recovery Cases", value: recoveryStats.total, icon: Package, color: "blue" },
    { title: "Pending", value: recoveryStats.pending, icon: Clock, color: "red" },
    { title: "Contacted", value: recoveryStats.contacted, icon: Phone, color: "purple" },
    { title: "Rescheduled", value: recoveryStats.rescheduled, icon: CalendarCheck, color: "blue" },
    { title: "Resolved", value: recoveryStats.resolved, icon: CheckCircle2, color: "green" },
  ];

  const recoveryRate = recoveryStats.total
    ? ((recoveryStats.resolved / recoveryStats.total) * 100).toFixed(1)
    : "0.0";

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    const matching = ndrShipments.filter((shipment) => {
      if (!query) return true;

      return [
        shipment.ndrId,
        shipment.orderId,
        shipment.customerName,
        shipment.phone,
        shipment.city,
        shipment.ndrReason,
        shipment.paymentMode,
      ].some((value) => String(value ?? "").toLowerCase().includes(query));
    });

    return activePage === "Overview" ? matching.slice(0, 5) : matching;
  }, [ndrShipments, search, activePage]);

  const filteredNdrEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return ndrEvents;

    return ndrEvents.filter((event) =>
      [
        event.ndrId,
        event.awb,
        event.brand,
        event.reasonCode,
        event.city,
        event.paymentMode,
      ].some((value) => String(value ?? "").toLowerCase().includes(query))
    );
  }, [ndrEvents, search]);

  const handleNavigation = (page: string) => {
    const routes: Record<string, string> = {
      "Upload Data": "/upload",
      "AI Analysis": "/ai-analysis",
      Recommendations: "/recommendations",
      "Rescue Tracking": "/rescue-tracking",
    };

    if (page === "Analytics") {
      setActivePage("Analytics");
    } else if (routes[page]) {
      navigate(routes[page]);
    } else {
      setActivePage(page);
    }

    setSidebarOpen(false);
  };

  const handleRecoveryStatusChange = (
    shipment: Shipment,
    status: RecoveryStatus
  ) => {
    setRecoveryRecords(
      updateRecoveryStatus(shipment.shipmentId, status, shipment.orderId)
    );
  };

  return (
    <div className="dashboard-layout">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Truck size={23} />
          </div>

          <div>
            <h2>Dellivery</h2>
            <span>NDR RESCUE</span>
          </div>

          <button
            className="close-sidebar"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-section-label">MAIN MENU</div>

        <nav className="sidebar-nav">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`sidebar-link ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => handleNavigation(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="status-dot" />
            Local Demo Environment
          </div>
          <p>Smart Delivery Intelligence</p>
          <span>Frontend MVP</span>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="header-left">
            <button
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <h1>{activePage}</h1>
              <p>Monitor shipment performance and recovery operations.</p>
            </div>
          </div>

          <div className="header-right">
            <div className="header-search">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search NDR records..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <button className="notification-btn" aria-label="Notifications">
              <Bell size={19} />
              <span />
            </button>

            <div className="profile-avatar">V</div>
          </div>
        </header>

        {activePage === "Analytics" ? (
          <Analytics />
        ) : (
          <>
            {activePage === "Overview" && (
              <>
                <section className="dashboard-banner">
                  <div>
                    <span className="banner-tag">
                      <Activity size={14} />
                      DELIVERY INTELLIGENCE
                    </span>

                    <h2>Turn Failed Deliveries Into Successful Outcomes.</h2>

                    <p>
                      Monitor non-delivery reports, understand failure reasons,
                      and discover actionable rescue opportunities.
                    </p>

                    <button
                      className="banner-button"
                      onClick={() => navigate("/upload")}
                    >
                      Upload NDR Data
                      <ArrowUpRight size={17} />
                    </button>
                  </div>

                  <div className="banner-visual">
                    <div className="visual-circle">
                      <Truck size={55} />
                    </div>
                    <span className="visual-label">SMART RESCUE SYSTEM</span>
                  </div>
                </section>

                <section className="stats-grid">
                  {stats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                      <div className="stat-card" key={stat.title}>
                        <div className={`stat-icon ${stat.color}`}>
                          <Icon size={21} />
                        </div>
                        <p>{stat.title}</p>
                        <h3>{stat.value}</h3>
                        <span>{stat.change}</span>
                      </div>
                    );
                  })}
                </section>

                {/* Real NDR dataset from MySQL */}
                <section
                  className="content-card"
                  style={{ marginTop: 24, padding: 24 }}
                >
                  <div className="card-heading">
                    <div>
                      <h3>
                        <Database
                          size={19}
                          style={{
                            display: "inline",
                            verticalAlign: "middle",
                            marginRight: 8,
                          }}
                        />
                        NDR Dataset Overview
                      </h3>
                      <p>
                        Actual NDR event analytics fetched from MySQL database
                      </p>
                    </div>

                    <span className="card-period">
                      {ndrLoading ? "Loading..." : ndrError ? "Connection Error" : "Backend Connected"}
                    </span>
                  </div>

                  {ndrLoading ? (
                    <p style={{ padding: "20px 0" }}>
                      Loading NDR dataset from backend...
                    </p>
                  ) : ndrError ? (
                    <p style={{ color: "#dc2626", padding: "16px 0" }}>
                      {ndrError} Please check that the backend server is running.
                    </p>
                  ) : ndrSummary ? (
                    <>
                      <div className="stats-grid">
                        <div className="stat-card">
                          <div className="stat-icon blue">
                            <Database size={21} />
                          </div>
                          <p>Total NDR Events</p>
                          <h3>
                            {ndrSummary.totalEvents.toLocaleString("en-IN")}
                          </h3>
                          <span>Records in MySQL</span>
                        </div>

                        <div className="stat-card">
                          <div className="stat-icon red">
                            <AlertTriangle size={21} />
                          </div>
                          <p>Customer Not Reachable</p>
                          <h3>
                            {(ndrSummary.reasonBreakdown.find(
                              (item) => item.reason === "CUSTOMER_NOT_REACHABLE"
                            )?.total ?? 0).toLocaleString("en-IN")}
                          </h3>
                          <span>Failure reason</span>
                        </div>

                        <div className="stat-card">
                          <div className="stat-icon purple">
                            <Package size={21} />
                          </div>
                          <p>Address Issues</p>
                          <h3>
                            {(ndrSummary.reasonBreakdown.find(
                              (item) => item.reason === "ADDRESS_ISSUE"
                            )?.total ?? 0).toLocaleString("en-IN")}
                          </h3>
                          <span>Address-related failures</span>
                        </div>

                        <div className="stat-card">
                          <div className="stat-icon green">
                            <CalendarCheck size={21} />
                          </div>
                          <p>Future Delivery Requests</p>
                          <h3>
                            {(ndrSummary.reasonBreakdown.find(
                              (item) =>
                                item.reason === "FUTURE_DELIVERY_REQUESTED"
                            )?.total ?? 0).toLocaleString("en-IN")}
                          </h3>
                          <span>Rescheduling opportunities</span>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                          gap: 20,
                          marginTop: 25,
                        }}
                      >
                        <div>
                          <h4 style={{ marginBottom: 14 }}>Failure Reasons</h4>
                          {ndrSummary.reasonBreakdown.map((item) => (
                            <div
                              key={item.reason}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: 10,
                                padding: "10px 0",
                                borderBottom: "1px solid #e5e7eb",
                                fontSize: 13,
                              }}
                            >
                              <span>
                                {(item.reason ?? "").replaceAll("_", " ")}
                              </span>
                              <strong>{item.total.toLocaleString("en-IN")}</strong>
                            </div>
                          ))}
                        </div>

                        <div>
                          <h4 style={{ marginBottom: 14 }}>Top Brands</h4>
                          {ndrSummary.brandBreakdown.slice(0, 5).map((item) => (
                            <div
                              key={item.brand}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: 10,
                                padding: "10px 0",
                                borderBottom: "1px solid #e5e7eb",
                                fontSize: 13,
                              }}
                            >
                              <span>{item.brand}</span>
                              <strong>{item.total.toLocaleString("en-IN")}</strong>
                            </div>
                          ))}
                        </div>

                        <div>
                          <h4 style={{ marginBottom: 14 }}>Payment Modes</h4>
                          {ndrSummary.paymentBreakdown.map((item) => (
                            <div
                              key={item.paymentMode}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                padding: "10px 0",
                                borderBottom: "1px solid #e5e7eb",
                                fontSize: 13,
                              }}
                            >
                              <span>{item.paymentMode}</span>
                              <strong>{item.total.toLocaleString("en-IN")}</strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : null}
                </section>

                <section
                  className="content-card"
                  style={{ marginTop: 24, padding: 24 }}
                >
                  <div className="card-heading">
                    <div>
                      <h3>Recovery Progress</h3>
                      <p>Live recovery status of uploaded NDR cases</p>
                    </div>
                    <strong>{recoveryRate}% Resolved</strong>
                  </div>

                  <div className="stats-grid">
                    {recoveryCards.map((card) => {
                      const Icon = card.icon;

                      return (
                        <div className="stat-card" key={card.title}>
                          <div className={`stat-icon ${card.color}`}>
                            <Icon size={21} />
                          </div>
                          <p>{card.title}</p>
                          <h3>{card.value}</h3>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="dashboard-content-grid">
                  <div className="content-card performance-card">
                    <div className="card-heading">
                      <div>
                        <h3>Delivery Performance</h3>
                        <p>Calculated from uploaded shipment records</p>
                      </div>
                      <span className="card-period">Live Local Data</span>
                    </div>

                    <div className="performance-body">
                      <div className="performance-chart">
                        <div className="chart-inner">
                          <strong>{successRate}%</strong>
                          <span>Success Rate</span>
                        </div>
                      </div>

                      <div className="chart-legend">
                        <div>
                          <span className="legend-dot success-dot" />
                          <p>Delivered / Resolved</p>
                          <strong>{successRate}%</strong>
                        </div>
                        <div>
                          <span className="legend-dot failed-dot" />
                          <p>Open NDR / Other</p>
                          <strong>
                            {(100 - Number(successRate)).toFixed(1)}%
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="content-card insights-card">
                    <div className="card-heading">
                      <div>
                        <h3>Smart Insights</h3>
                        <p>Rule-based operational observations</p>
                      </div>
                      <BrainCircuit size={22} />
                    </div>

                    <div className="insight-item">
                      <div className="insight-icon warning">
                        <AlertTriangle size={18} />
                      </div>
                      <div>
                        <strong>Open NDR Cases</strong>
                        <p>
                          {recoveryStats.pending} cases are awaiting the first
                          recovery action.
                        </p>
                      </div>
                    </div>

                    <div className="insight-item">
                      <div className="insight-icon positive">
                        <CheckCircle2 size={18} />
                      </div>
                      <div>
                        <strong>Resolved Cases</strong>
                        <p>
                          {recoveryStats.resolved} NDR cases have been marked
                          resolved.
                        </p>
                      </div>
                    </div>

                    <div className="insight-item">
                      <div className="insight-icon info">
                        <TrendingUp size={18} />
                      </div>
                      <div>
                        <strong>Recovery Opportunity</strong>
                        <p>
                          Prioritize high-risk cases and confirm customer
                          availability.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Recent records from the 2000-event dataset */}
                <section className="content-card records-card" style={{ marginTop: 24 }}>
                  <div className="card-heading records-heading">
                    <div>
                      <h3>Recent NDR Dataset Events</h3>
                      <p>Sample records retrieved directly from the backend</p>
                    </div>
                    <span className="card-period">
                      {ndrEvents.length} records loaded
                    </span>
                  </div>

                  <div className="table-wrapper">
                    <table className="ndr-table">
                      <thead>
                        <tr>
                          <th>NDR ID</th>
                          <th>AWB</th>
                          <th>Brand</th>
                          <th>City</th>
                          <th>Failure Reason</th>
                          <th>Attempts</th>
                          <th>Payment</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredNdrEvents.map((event) => (
                          <tr key={event.ndrId}>
                            <td className="ndr-id">{event.ndrId}</td>
                            <td>{event.awb}</td>
                            <td>{event.brand}</td>
                            <td>{event.city || "—"}</td>
                            <td>{event.reasonCode.replaceAll("_", " ")}</td>
                            <td>{event.attemptNo}</td>
                            <td>{event.paymentMode}</td>
                          </tr>
                        ))}

                        {filteredNdrEvents.length === 0 && (
                          <tr>
                            <td colSpan={7} className="empty-records">
                              No matching NDR dataset records found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}

            <section className="content-card records-card">
              <div className="card-heading records-heading">
                <div>
                  <h3>
                    {activePage === "Overview"
                      ? "Recent Uploaded NDR Records"
                      : "All Uploaded NDR Records"}
                  </h3>
                  <p>Uploaded non-delivery report records</p>
                </div>

                <button
                  className="view-all-btn"
                  onClick={() => setActivePage("NDR Records")}
                >
                  View Records
                  <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="table-wrapper">
                <table className="ndr-table">
                  <thead>
                    <tr>
                      <th>NDR ID</th>
                      <th>Order / AWB</th>
                      <th>Customer</th>
                      <th>City</th>
                      <th>Failure Reason</th>
                      <th>Recovery Status</th>
                      <th>Risk</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredRecords.map((shipment) => {
                      const risk = analyzeShipmentRisk(shipment);
                      const status = getRecoveryStatus(
                        shipment.shipmentId,
                        recoveryRecords
                      );

                      return (
                        <tr key={shipment.shipmentId}>
                          <td className="ndr-id">
                            {shipment.ndrId || shipment.shipmentId}
                          </td>
                          <td>{shipment.orderId}</td>
                          <td>{shipment.customerName}</td>
                          <td>{shipment.city || "—"}</td>
                          <td>{shipment.ndrReason || "Unknown"}</td>
                          <td>
                            <select
                              className="recovery-status-select"
                              value={status}
                              onChange={(event) =>
                                handleRecoveryStatusChange(
                                  shipment,
                                  event.target.value as RecoveryStatus
                                )
                              }
                            >
                              <option value="Pending">Pending</option>
                              <option value="Contacted">Contacted</option>
                              <option value="Rescheduled">Rescheduled</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                          </td>
                          <td>
                            <span
                              className={`risk-badge ${risk.riskLevel.toLowerCase()}`}
                            >
                              {risk.riskLevel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredRecords.length === 0 && (
                      <tr>
                        <td colSpan={7} className="empty-records">
                          {shipments.length === 0
                            ? "No shipment data uploaded yet. Use Upload Data to import a CSV or JSON file."
                            : "No matching uploaded NDR records found."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        <footer className="dashboard-footer">
          <span>© 2026 Dellivery NDR Rescue</span>
          <span>Smart Delivery Intelligence Platform</span>
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
