import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Package,
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp,
  Activity,
  Target,
  Truck,
  ArrowUpRight,
} from "lucide-react";

import { getShipments, subscribeToShipments } from "../services/shipmentService";
import {
  getRecoveryRecords,
  getRecoveryStatus,
  subscribeToRecovery,
  type RecoveryRecord,
} from "../services/recoveryService";
import type { Shipment } from "../services/csvService";
import "./Analytics.css";

function Analytics() {
  const [shipments, setShipments] = useState<Shipment[]>(getShipments);
  const [recoveryRecords, setRecoveryRecords] = useState<RecoveryRecord[]>(getRecoveryRecords);

  useEffect(() => {
    const unsubscribeShipments = subscribeToShipments(() => setShipments(getShipments()));
    const unsubscribeRecovery = subscribeToRecovery(() => setRecoveryRecords(getRecoveryRecords()));
    return () => {
      unsubscribeShipments();
      unsubscribeRecovery();
    };
  }, []);

  const ndrShipments = useMemo(
    () => shipments.filter((shipment) => shipment.deliveryStatus === "NDR"),
    [shipments]
  );
  const total = shipments.length;
  const ndr = ndrShipments.length;
  const delivered = shipments.filter((shipment) => shipment.deliveryStatus === "Delivered").length;

  const recoveryStats = useMemo(() => {
    const counts = { resolved: 0, contacted: 0, rescheduled: 0, pending: 0 };
    ndrShipments.forEach((shipment) => {
      const status = getRecoveryStatus(shipment.shipmentId, recoveryRecords);
      if (status === "Resolved") counts.resolved += 1;
      else if (status === "Contacted") counts.contacted += 1;
      else if (status === "Rescheduled") counts.rescheduled += 1;
      else counts.pending += 1;
    });
    return counts;
  }, [ndrShipments, recoveryRecords]);

  const recovered = recoveryStats.resolved;
  const pending = ndr - recovered;
  const ndrRate = total ? (ndr / total) * 100 : 0;
  const recoveryRate = ndr ? (recovered / ndr) * 100 : 0;

  const reasons = useMemo(
    () => ndrShipments.reduce<Record<string, number>>((acc, shipment) => {
      const reason = shipment.ndrReason || "Other";
      acc[reason] = (acc[reason] || 0) + 1;
      return acc;
    }, {}),
    [ndrShipments]
  );

  const stats = [
    { title: "Total Shipments", value: total, icon: Package, color: "cyan", progress: total ? 100 : 0 },
    { title: "NDR Shipments", value: ndr, icon: AlertTriangle, color: "orange", progress: ndrRate },
    { title: "Delivered Shipments", value: delivered, icon: CheckCircle2, color: "green", progress: total ? (delivered / total) * 100 : 0 },
    { title: "Pending Recovery", value: pending, icon: Clock, color: "purple", progress: total ? (pending / total) * 100 : 0 },
  ];

  const statusData = [
    { name: "Resolved", value: recovered, color: "green" },
    { name: "Open NDR", value: pending, color: "orange" },
    { name: "Delivered", value: delivered, color: "cyan" },
  ];

  const colors = ["cyan", "purple", "orange", "pink", "green"];
  const recoveredPercent = total ? (recovered / total) * 100 : 0;
  const pendingPercent = total ? (pending / total) * 100 : 0;
  const pendingEnd = recoveredPercent + pendingPercent;
  const donutBackground = total
    ? `conic-gradient(#34d399 0% ${recoveredPercent}%, #fb923c ${recoveredPercent}% ${pendingEnd}%, #22d3ee ${pendingEnd}% 100%)`
    : "#26334e";

  return (
    <div className="analytics-page">
      <div className="analytics-background">
        <div className="glow glow-blue" />
        <div className="glow glow-purple" />
        <div className="glow glow-cyan" />
      </div>

      <div className="analytics-content">
        <header className="analytics-header">
          <div className="analytics-heading">
            <div className="analytics-eyebrow"><Activity size={17} />DELIVERY INTELLIGENCE CENTER</div>
            <h1>Analytics <span>Overview</span></h1>
            <p>Monitor shipment performance and optimize recovery operations.</p>
          </div>
          <div className="analytics-live-status"><span className="live-dot" />Shipment Dashboard</div>
        </header>

        <section className="analytics-stats-grid">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div className={`analytics-stat-card ${item.color}`} key={item.title}>
                <div className="analytics-stat-top"><div className="analytics-stat-icon"><Icon size={24} /></div><ArrowUpRight size={20} className="stat-arrow" /></div>
                <p>{item.title}</p>
                <h2>{item.value.toLocaleString("en-IN")}</h2>
                <div className="stat-progress-track"><div className="stat-progress-fill" style={{ width: `${item.progress}%` }} /></div>
                <span className="stat-caption">Based on uploaded shipment data</span>
              </div>
            );
          })}
        </section>

        <section className="analytics-main-grid">
          <div className="analytics-panel">
            <div className="analytics-panel-header">
              <div className="panel-icon blue-icon"><BarChart3 size={24} /></div>
              <div><h2>Recovery Performance</h2><p>Overall shipment performance metrics</p></div>
            </div>

            <div className="performance-metrics">
              <div className="performance-item">
                <div className="performance-info"><div><h3>NDR Rate</h3><p>Failed delivery percentage</p></div><strong className="orange-text">{ndrRate.toFixed(1)}%</strong></div>
                <div className="performance-track"><div className="performance-fill orange-fill" style={{ width: `${ndrRate}%` }} /></div>
              </div>
              <div className="performance-item">
                <div className="performance-info"><div><h3>Recovery Success Rate</h3><p>Resolved cases divided by NDR cases</p></div><strong className="green-text">{recoveryRate.toFixed(1)}%</strong></div>
                <div className="performance-track"><div className="performance-fill green-fill" style={{ width: `${recoveryRate}%` }} /></div>
              </div>
            </div>

            <div className="performance-footer">
              <div><span className="footer-dot orange-dot" /><span>NDR Cases</span><strong>{ndr}</strong></div>
              <div><span className="footer-dot green-dot" /><span>Resolved</span><strong>{recovered}</strong></div>
              <div><span className="footer-dot" style={{ background: "#a78bfa" }} /><span>Contacted</span><strong>{recoveryStats.contacted}</strong></div>
            </div>
          </div>

          <div className="analytics-panel">
            <div className="analytics-panel-header">
              <div className="panel-icon purple-icon"><Target size={24} /></div>
              <div><h2>Shipment Status</h2><p>Delivered and NDR recovery distribution</p></div>
            </div>

            <div className="status-chart-layout">
              <div className="donut-chart" style={{ background: donutBackground }}>
                <div className="donut-inner"><strong>{total}</strong><span>Shipments</span></div>
              </div>
              <div className="status-legend">
                {statusData.map((item) => (
                  <div className="status-legend-item" key={item.name}>
                    <div className="legend-details"><span className={`legend-dot ${item.color}-dot`} /><span>{item.name}</span></div>
                    <strong>{item.value}</strong>
                    <div className="legend-track"><div className={`legend-fill ${item.color}-fill`} style={{ width: `${total ? (item.value / total) * 100 : 0}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="analytics-panel reasons-panel">
          <div className="analytics-panel-header">
            <div className="panel-icon orange-icon"><AlertTriangle size={24} /></div>
            <div><h2>NDR Reason Breakdown</h2><p>Understand the causes of delivery failures</p></div>
          </div>

          {Object.keys(reasons).length === 0 ? (
            <div className="analytics-empty-state"><Package size={38} /><h3>No NDR Data Available</h3><p>Upload shipment records to view failure reason analytics.</p></div>
          ) : (
            <div className="reason-list">
              {Object.entries(reasons).sort((a, b) => b[1] - a[1]).map(([reason, count], index) => {
                const percentage = ndr ? (count / ndr) * 100 : 0;
                return (
                  <div className="reason-item" key={reason}>
                    <div className="reason-info"><span>{reason}</span><strong>{count}<small> ({percentage.toFixed(1)}%)</small></strong></div>
                    <div className="reason-track"><div className={`reason-fill ${colors[index % colors.length]}`} style={{ width: `${percentage}%` }} /></div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="analytics-insights">
          <div className="insights-glow" />
          <div className="insights-content">
            <div className="insights-icon"><TrendingUp size={27} /></div>
            <div className="insights-text">
              <h2>Analytics Insights</h2>
              <p>{total ? `${ndr} shipments are NDR cases out of ${total} total shipments. Recovery success rate is ${recoveryRate.toFixed(1)}%. ${pending} NDR cases are not yet resolved.` : "Upload shipment data to generate analytics insights and recovery recommendations."}</p>
              {pending > 0 && <div className="insights-warning"><Clock size={16} />{pending} shipments still need recovery follow-up</div>}
            </div>
          </div>
        </section>

        <footer className="analytics-footer"><Truck size={14} />Delivery Intelligence<span className="footer-separator">•</span>Shipment Recovery Analytics</footer>
      </div>
    </div>
  );
}

export default Analytics;
