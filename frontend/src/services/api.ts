
const API_BASE_URL = "http://localhost:5000/api";

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "API request failed");
  }

  return result as T;
}

export const api = {
  getShipments: () =>
    apiRequest<{ success: boolean; data: any[] }>("/shipments"),

  saveShipments: (shipments: any[]) =>
    apiRequest<{ success: boolean; count: number }>("/shipments", {
      method: "POST",
      body: JSON.stringify({ shipments }),
    }),

  getRecoveryRecords: () =>
    apiRequest<{ success: boolean; data: any[] }>("/recovery"),

  updateRecoveryStatus: (
    shipmentId: string,
    orderId: string,
    status: string
  ) =>
    apiRequest("/recovery/" + encodeURIComponent(shipmentId), {
      method: "PUT",
      body: JSON.stringify({ orderId, status }),
    }),

  clearShipments: () =>
    apiRequest("/shipments", {
      method: "DELETE",
    }),
};
