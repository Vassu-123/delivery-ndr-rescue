import type { Shipment } from "./csvService";

export interface ShipmentRisk {
  shipmentId: string;
  orderId: string;
  customerName: string;
  reason: string;
  riskScore: number;
  riskLevel: "High" | "Medium" | "Low";
  explanation: string;
  recommendation: string;
}

export type ShipmentRiskInput = Pick<
  Shipment,
  "shipmentId" | "orderId" | "customerName" | "ndrReason"
> & Partial<Pick<Shipment, "deliveryAttempts" | "courierRemark" | "paymentMode" | "codAmount">>;

/**
 * Explainable rule-based risk scoring. This is not a trained ML model;
 * scores are operational heuristics and should be calibrated with pilot outcomes.
 */
export const analyzeShipmentRisk = (shipment: ShipmentRiskInput): ShipmentRisk => {
  const reason = `${shipment.ndrReason ?? ""} ${shipment.courierRemark ?? ""}`
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

  const attempts = Math.max(0, Number(shipment.deliveryAttempts) || 0);
  let riskScore = 35;
  let explanation = "The delivery attempt failed and the exact cause needs verification.";
  let recommendation = "Contact the customer, verify delivery details and arrange another attempt.";

  if (
    reason.includes("wrong address") ||
    reason.includes("incorrect address") ||
    reason.includes("address issue") ||
    reason.includes("incomplete address") ||
    reason.includes("address not found")
  ) {
    riskScore = 88;
    explanation = "The shipment may have an incorrect or incomplete delivery address.";
    recommendation = "Contact the customer and verify the complete address, landmark and PIN code before reattempting delivery.";
  } else if (
    reason.includes("refused") ||
    reason.includes("customer rejected") ||
    reason.includes("not ordered")
  ) {
    riskScore = 78;
    explanation = "The customer refused the shipment or indicated that the order was not expected.";
    recommendation = "Confirm that the customer placed the order and understand the refusal reason before scheduling another attempt.";
  } else if (
    reason.includes("unavailable") ||
    reason.includes("not available") ||
    reason.includes("door locked") ||
    reason.includes("customer absent")
  ) {
    riskScore = 72;
    explanation = "The customer or recipient was not available during the delivery attempt.";
    recommendation = "Contact the customer and agree on a suitable delivery time before the next attempt.";
  } else if (
    reason.includes("phone") ||
    reason.includes("not reachable") ||
    reason.includes("switched off") ||
    reason.includes("not responding")
  ) {
    riskScore = 62;
    explanation = "The customer could not be reached using the available contact details.";
    recommendation = "Retry at a suitable time and verify whether an alternate contact method is available.";
  } else if (
    reason.includes("delay") ||
    reason.includes("delayed") ||
    reason.includes("late delivery")
  ) {
    riskScore = 52;
    explanation = "The shipment experienced a delivery delay that may require a new delivery slot.";
    recommendation = "Check the latest courier movement and coordinate a revised delivery attempt.";
  }

  if (attempts >= 3) {
    riskScore += 8;
    explanation += " Multiple delivery attempts indicate that the case needs closer follow-up.";
  } else if (attempts === 2) {
    riskScore += 4;
  }

  if (shipment.paymentMode?.toLowerCase() === "cod" && Number(shipment.codAmount) > 0) {
    explanation += " The shipment is cash-on-delivery, so reconfirm payment readiness with the customer.";
  }

  riskScore = Math.max(0, Math.min(100, Math.round(riskScore)));

  const riskLevel: ShipmentRisk["riskLevel"] =
    riskScore >= 75 ? "High" : riskScore >= 50 ? "Medium" : "Low";

  return {
    shipmentId: shipment.shipmentId,
    orderId: shipment.orderId,
    customerName: shipment.customerName,
    reason: shipment.ndrReason || "Unknown",
    riskScore,
    riskLevel,
    explanation,
    recommendation,
  };
};

export const analyzeShipments = (shipments: Shipment[]): ShipmentRisk[] =>
  shipments
    .filter((shipment) => shipment.deliveryStatus === "NDR")
    .map((shipment) => analyzeShipmentRisk(shipment))
    .sort((a, b) => b.riskScore - a.riskScore);
