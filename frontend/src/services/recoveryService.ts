
import { api } from "./api";

export type RecoveryStatus =
  | "Pending"
  | "Contacted"
  | "Rescheduled"
  | "Resolved";

export interface RecoveryRecord {
  shipmentId: string;
  orderId: string;
  status: RecoveryStatus;
  updatedAt: string;
}

const RECOVERY_EVENT = "recoveryUpdated";

let cachedRecords: RecoveryRecord[] = [];

const normalizeStatus = (value: unknown): RecoveryStatus => {
  const status = String(value ?? "Pending").toLowerCase().trim();

  if (["contacted", "customer contacted", "address verification"].includes(status)) {
    return "Contacted";
  }

  if (status === "rescheduled") return "Rescheduled";

  if (["resolved", "recovered", "delivered"].includes(status)) {
    return "Resolved";
  }

  return "Pending";
};

export const getRecoveryRecords = (): RecoveryRecord[] => {
  return cachedRecords;
};

export const loadRecoveryRecordsFromBackend =
  async (): Promise<RecoveryRecord[]> => {
    try {
      const response = await api.getRecoveryRecords();

      cachedRecords = response.data.map((record) => ({
        ...record,
        status: normalizeStatus(record.status),
      }));

      window.dispatchEvent(new Event(RECOVERY_EVENT));

      return cachedRecords;
    } catch (error) {
      console.error("Unable to load recovery records:", error);
      throw error;
    }
  };

export const getRecoveryStatus = (
  shipmentId: string,
  records: RecoveryRecord[] = cachedRecords
): RecoveryStatus => {
  const matchingRecord = records.find(
    (record) =>
      record.shipmentId === shipmentId ||
      record.orderId === shipmentId
  );

  return matchingRecord?.status ?? "Pending";
};

export const updateRecoveryStatus = (
  shipmentId: string,
  status: RecoveryStatus,
  orderId: string = shipmentId
): RecoveryRecord[] => {
  const updatedRecord: RecoveryRecord = {
    shipmentId,
    orderId,
    status,
    updatedAt: new Date().toISOString(),
  };

  const existingIndex = cachedRecords.findIndex(
    (record) =>
      record.shipmentId === shipmentId ||
      record.orderId === orderId
  );

  if (existingIndex >= 0) {
    cachedRecords = cachedRecords.map((record, index) =>
      index === existingIndex ? updatedRecord : record
    );
  } else {
    cachedRecords = [...cachedRecords, updatedRecord];
  }

  window.dispatchEvent(new Event(RECOVERY_EVENT));

  void api.updateRecoveryStatus(shipmentId, orderId, status)
    .then(() => {
      console.log("Recovery status saved to MySQL!");
    })
    .catch((error) => {
      console.error("Unable to save recovery status:", error);
    });

  return cachedRecords;
};

export const subscribeToRecovery = (
  callback: () => void
): (() => void) => {
  const handleCustomEvent = () => callback();

  window.addEventListener(RECOVERY_EVENT, handleCustomEvent);

  return () => {
    window.removeEventListener(RECOVERY_EVENT, handleCustomEvent);
  };
};
