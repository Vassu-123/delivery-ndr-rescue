import type { Shipment } from "./csvService";

export interface NDRAnalysis {
  reason: string;
  count: number;
  percentage: number;
  recommendation: string;
}

const getRecommendation = (reason: string): string => {
  const value = reason.toLowerCase().replace(/[_-]/g, " ");

  if (value.includes("address")) {
    return "Verify the full delivery address, landmark and PIN code with the customer.";
  }
  if (value.includes("unavailable") || value.includes("not available") || value.includes("door locked")) {
    return "Contact the customer and schedule another attempt at a suitable time.";
  }
  if (value.includes("refused") || value.includes("not ordered")) {
    return "Confirm the customer's order intent and understand the reason for refusal.";
  }
  if (value.includes("phone") || value.includes("not reachable")) {
    return "Retry customer contact and verify whether an alternate contact method is available.";
  }
  if (value.includes("delay")) {
    return "Check courier movement and arrange a revised delivery slot.";
  }

  return "Contact the customer, verify delivery details and agree on the next action.";
};

export const analyzeNDR = (shipments: Shipment[]): NDRAnalysis[] => {
  const ndrShipments = shipments.filter(
    (shipment) => shipment.deliveryStatus === "NDR"
  );

  const reasonCounts: Record<string, number> = {};

  ndrShipments.forEach((shipment) => {
    const reason = shipment.ndrReason.trim() || "Unknown";
    reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
  });

  return Object.entries(reasonCounts)
    .map(([reason, count]) => ({
      reason,
      count,
      percentage: ndrShipments.length
        ? Math.round((count / ndrShipments.length) * 100)
        : 0,
      recommendation: getRecommendation(reason),
    }))
    .sort((a, b) => b.count - a.count);
};
