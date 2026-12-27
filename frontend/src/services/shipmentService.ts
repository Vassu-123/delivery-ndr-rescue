
import type { Shipment } from "./csvService";
import { api } from "./api";

const SHIPMENT_EVENT = "shipmentsUpdated";

let cachedShipments: Shipment[] = [];

export const getShipments = (): Shipment[] => {
  return cachedShipments;
};

export const loadShipmentsFromBackend = async (): Promise<Shipment[]> => {
  const response = await api.getShipments();

  cachedShipments = response.data as Shipment[];

  window.dispatchEvent(new Event(SHIPMENT_EVENT));

  return cachedShipments;
};

export const saveShipments = async (
  shipments: Shipment[]
): Promise<void> => {
  // Wait until MySQL confirms the save.
  await api.saveShipments(shipments);

  cachedShipments = shipments;

  window.dispatchEvent(new Event(SHIPMENT_EVENT));

  console.log("Shipments saved successfully to MySQL!");
};

export const clearShipments = async (): Promise<void> => {
  await api.clearShipments();

  cachedShipments = [];

  window.dispatchEvent(new Event(SHIPMENT_EVENT));

  console.log("Shipments cleared from MySQL!");
};

export const subscribeToShipments = (
  callback: () => void
): (() => void) => {
  const handleCustomEvent = () => callback();

  window.addEventListener(SHIPMENT_EVENT, handleCustomEvent);

  return () => {
    window.removeEventListener(SHIPMENT_EVENT, handleCustomEvent);
  };
};
