import type { Shipment } from "./csvService";
import { analyzeShipmentRisk } from "./aiAnalysisService";

export interface RescuePriority {
  shipmentId: string;
  orderId: string;
  customerName: string;
  reason: string;
  attempts: number;
  priorityScore: number;
  priority: "High" | "Medium" | "Low";
  action: string;
}

export const analyzeRescuePriority = (shipments: Shipment[]): RescuePriority[] =>
  shipments
    .filter((shipment) => shipment.deliveryStatus === "NDR")
    .map((shipment) => {
      const risk = analyzeShipmentRisk(shipment);

      return {
        shipmentId: shipment.shipmentId,
        orderId: shipment.orderId,
        customerName: shipment.customerName,
        reason: shipment.ndrReason || "Unknown",
        attempts: shipment.deliveryAttempts,
        priorityScore: risk.riskScore,
        priority: risk.riskLevel,
        action: risk.recommendation,
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);
