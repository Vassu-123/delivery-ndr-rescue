import { useEffect, useMemo, useState } from "react";
import { getShipments, subscribeToShipments } from "../services/shipmentService";
import {
  getRecoveryRecords,
  getRecoveryStatus,
  subscribeToRecovery,
  updateRecoveryStatus,
  type RecoveryRecord,
  type RecoveryStatus,
} from "../services/recoveryService";
import { analyzeShipments } from "../services/aiAnalysisService";
import "./RescueTracking.css";

function RescueTracking() {
  const [shipments, setShipments] = useState(getShipments);
  const [recoveryRecords, setRecoveryRecords] = useState<RecoveryRecord[]>(getRecoveryRecords);

  useEffect(() => {
    const unsubscribeShipments = subscribeToShipments(() => setShipments(getShipments()));
    const unsubscribeRecovery = subscribeToRecovery(() => setRecoveryRecords(getRecoveryRecords()));
    return () => {
      unsubscribeShipments();
      unsubscribeRecovery();
    };
  }, []);

  const riskResults = useMemo(() => analyzeShipments(shipments), [shipments]);
  const ndrShipments = shipments.filter((shipment) => shipment.deliveryStatus === "NDR");

  const trackedShipments = ndrShipments.map((shipment) => ({
    shipment,
    risk: riskResults.find((item) => item.shipmentId === shipment.shipmentId),
    recoveryStatus: getRecoveryStatus(shipment.shipmentId, recoveryRecords),
  }));

  const resolved = trackedShipments.filter((item) => item.recoveryStatus === "Resolved").length;
  const pending = trackedShipments.length - resolved;
  const contacted = trackedShipments.filter((item) => item.recoveryStatus === "Contacted").length;
  const rescheduled = trackedShipments.filter((item) => item.recoveryStatus === "Rescheduled").length;

  const updateStatus = (shipmentId: string, orderId: string, status: RecoveryStatus) => {
    setRecoveryRecords(updateRecoveryStatus(shipmentId, status, orderId));
  };

  return (
    <div className="rescue-page">
      <div className="rescue-header">
        <div><h1>Rescue Tracking</h1><p>Track and manage failed shipment recovery progress.</p></div>
        <div className="rescue-header-icon">🚚</div>
      </div>

      <div className="rescue-stats">
        <div className="rescue-stat-card"><span>📦</span><div><h2>{trackedShipments.length}</h2><p>Total NDR Shipments</p></div></div>
        <div className="rescue-stat-card"><span>⏳</span><div><h2>{pending}</h2><p>Open Recovery Cases</p></div></div>
        <div className="rescue-stat-card"><span>✅</span><div><h2>{resolved}</h2><p>Resolved Shipments</p></div></div>
        <div className="rescue-stat-card"><span>📞</span><div><h2>{contacted}</h2><p>Contacted</p></div></div>
        <div className="rescue-stat-card"><span>🗓️</span><div><h2>{rescheduled}</h2><p>Rescheduled</p></div></div>
      </div>

      <div className="rescue-section-heading">
        <div><h2>Shipment Recovery Status</h2><p>Update the recovery progress for each NDR shipment.</p></div>
      </div>

      {trackedShipments.length === 0 ? (
        <div className="rescue-empty">
          <h3>No NDR Shipments Available</h3>
          <p>Please upload shipment data containing failed delivery records first.</p>
        </div>
      ) : (
        <div className="rescue-table-container">
          <table className="rescue-table">
            <thead>
              <tr><th>Order / AWB</th><th>Customer</th><th>NDR Reason</th><th>Risk Level</th><th>Recovery Status</th><th>Update Status</th></tr>
            </thead>
            <tbody>
              {trackedShipments.map(({ shipment, risk, recoveryStatus }) => (
                <tr key={shipment.shipmentId}>
                  <td><strong>{shipment.orderId}</strong></td>
                  <td>{shipment.customerName}</td>
                  <td>{shipment.ndrReason || "Unknown"}</td>
                  <td><span className={`rescue-risk ${(risk?.riskLevel ?? "Low").toLowerCase()}`}>{risk?.riskLevel ?? "Low"}</span></td>
                  <td><span className={`rescue-status ${recoveryStatus.toLowerCase()}`}>{recoveryStatus}</span></td>
                  <td>
                    <select
                      value={recoveryStatus}
                      onChange={(event) => updateStatus(
                        shipment.shipmentId,
                        shipment.orderId,
                        event.target.value as RecoveryStatus
                      )}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Rescheduled">Rescheduled</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="rescue-method-note">Recovery status is shared with the Dashboard and Analytics modules.</p>
    </div>
  );
}

export default RescueTracking;
