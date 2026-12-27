import { useEffect, useMemo, useState } from "react";
import { getShipments, subscribeToShipments } from "../services/shipmentService";
import { analyzeShipments } from "../services/aiAnalysisService";
import "./Recommendations.css";

const Recommendations = () => {
  const [shipments, setShipments] = useState(getShipments);

  useEffect(() => subscribeToShipments(() => setShipments(getShipments())), []);

  const recommendations = useMemo(
    () => analyzeShipments(shipments),
    [shipments]
  );

  const highRisk = recommendations.filter((item) => item.riskLevel === "High").length;
  const mediumRisk = recommendations.filter((item) => item.riskLevel === "Medium").length;
  const lowRisk = recommendations.filter((item) => item.riskLevel === "Low").length;

  return (
    <div className="recommendations-page">
      <div className="recommendations-header">
        <div>
          <h1>Recovery Recommendations</h1>
          <p>Actionable recovery steps for failed shipments based on their risk level and NDR reason.</p>
        </div>
      </div>

      <div className="recommendations-summary">
        <div className="recommendation-stat"><h3>{recommendations.length}</h3><p>Total Recommendations</p></div>
        <div className="recommendation-stat"><h3>{highRisk}</h3><p>High Risk</p></div>
        <div className="recommendation-stat"><h3>{mediumRisk}</h3><p>Medium Risk</p></div>
        <div className="recommendation-stat"><h3>{lowRisk}</h3><p>Low Risk</p></div>
      </div>

      <div className="recommendations-list">
        {recommendations.length === 0 ? (
          <div className="recommendations-empty">
            <h2>No Recommendations Yet</h2>
            <p>Upload shipment data to generate recovery recommendations.</p>
          </div>
        ) : (
          recommendations.map((item) => (
            <div className="recommendation-card" key={item.shipmentId}>
              <div className="recommendation-card-header">
                <div><h2>{item.orderId}</h2><p>{item.customerName}</p></div>
                <span className={`risk-badge ${item.riskLevel.toLowerCase()}`}>{item.riskLevel} Risk</span>
              </div>

              <div className="recommendation-details">
                <p><strong>NDR Reason:</strong> {item.reason}</p>
                <p><strong>Risk Score:</strong> {item.riskScore}/100</p>
                <p><strong>Explanation:</strong> {item.explanation}</p>
                <div className="recommendation-action"><strong>Recommended Action</strong><p>{item.recommendation}</p></div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Recommendations;
